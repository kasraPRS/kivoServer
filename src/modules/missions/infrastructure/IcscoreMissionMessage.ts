import { createHash } from "node:crypto";
import type { ImportedMissionEvent, MissionSnapshot } from "../domain/MissionSnapshot.js";

export const ICSCORE_EXCHANGE = "icscore.integration";
export const ICSCORE_ROUTING_KEY = "icscore.operational-assignment.ready";
export const MAX_MISSION_BYTES = 2 * 1024 * 1024;
const EVENT_TYPE = "mission.assignment-completed.v1";

export class InvalidMissionMessage extends Error {}

function requireValue(condition: unknown, field: string): asserts condition {
  if (!condition) throw new InvalidMissionMessage(field);
}

function record(value: unknown, field: string): Record<string, unknown> {
  requireValue(value && typeof value === "object" && !Array.isArray(value), field);
  return value as Record<string, unknown>;
}

export function normalizeMissionUuid(value: unknown): string | undefined {
  if (typeof value !== "string" ||
      !/^(?:[\da-f]{32}|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/i.test(value)) return;
  const compact = value.toLowerCase().replaceAll("-", "");
  if (/^0+$/.test(compact)) return;
  return compact.replace(/^(........)(....)(....)(....)(............)$/, "$1-$2-$3-$4-$5");
}

function uuid(value: unknown, field: string): string {
  const id = normalizeMissionUuid(value);
  requireValue(id, field);
  return id;
}

function integer(value: unknown, field: string, min = 1): number {
  requireValue(typeof value === "number" && Number.isInteger(value) && value >= min && value <= 2147483647, field);
  return value;
}

function string(value: unknown, field: string, max = 255): string {
  requireValue(typeof value === "string" && value.trim() && value.length <= max &&
    !value.includes("\u0000") && !/[\uD800-\uDFFF]/u.test(value), field);
  return value;
}

function instant(value: unknown, field: string): string {
  requireValue(typeof value === "string", field);
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d{1,7})?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
  requireValue(match, field);
  const calendar = new Date(`${match[1]}T${match[2]}Z`);
  const date = new Date(value);
  requireValue(Number.isFinite(calendar.getTime()) && calendar.toISOString().slice(0, 19) === `${match[1]}T${match[2]}` &&
    Number.isFinite(date.getTime()), field);
  return date.toISOString();
}

function geometry(value: unknown): MissionSnapshot["serviceArea"]["serviceAreaGeoJson"] {
  const { type, coordinates } = record(value, "serviceAreaGeoJson");
  requireValue((type === "Polygon" || type === "MultiPolygon") && Array.isArray(coordinates), "geometry type");
  const polygons = type === "Polygon" ? [coordinates] : coordinates;
  requireValue(polygons.length > 0, "geometry polygons");
  let vertices = 0;
  for (const polygon of polygons) {
    requireValue(Array.isArray(polygon) && polygon.length > 0, "geometry rings");
    for (const ring of polygon) {
      requireValue(Array.isArray(ring) && ring.length >= 4, "geometry ring length");
      vertices += ring.length;
      requireValue(vertices <= 50000, "geometry vertex limit");
      for (const position of ring) {
        requireValue(Array.isArray(position) && position.length === 2 &&
          position.every(n => typeof n === "number" && Number.isFinite(n)) &&
          Math.abs(position[0]) <= 180 && Math.abs(position[1]) <= 90, "geometry position");
      }
      const last = ring[ring.length - 1];
      requireValue(ring[0][0] === last[0] && ring[0][1] === last[1], "geometry ring closure");
    }
  }
  return { type, coordinates };
}

function canonical(value: unknown, depth = 0): string {
  requireValue(depth <= 32, "JSON nesting limit");
  if (Array.isArray(value)) return `[${value.map(item => canonical(item, depth + 1)).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonical(item, depth + 1)}`).join(",")}}`;
  }
  requireValue(typeof value !== "number" || Number.isFinite(value), "JSON number");
  return JSON.stringify(value);
}

const hash = (value: unknown) => createHash("sha256").update(canonical(value)).digest("hex");

export function parseIcscoreMission(body: Buffer, messageId: unknown): ImportedMissionEvent {
  requireValue(body.length <= MAX_MISSION_BYTES, "message size");
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch {
    throw new InvalidMissionMessage("invalid JSON");
  }

  const envelope = record(json, "envelope");
  requireValue(envelope.eventType === EVENT_TYPE && envelope.schemaVersion === 1, "event type or schema version");
  requireValue(envelope.aggregateType === "FleetMission" && envelope.producer === "icscore-user-api", "aggregate or producer");
  const eventId = uuid(envelope.eventId, "eventId");
  requireValue(uuid(messageId, "messageId") === eventId, "messageId mismatch");
  const payload = record(envelope.payload, "payload");
  const missionId = uuid(payload.missionId, "missionId");
  requireValue(uuid(envelope.aggregateId, "aggregateId") === missionId, "aggregateId mismatch");
  requireValue(payload.status === "Active", "mission status");

  const driver = record(payload.driver, "driver");
  const vehicle = record(payload.vehicle, "vehicle");
  const area = record(payload.serviceArea, "serviceArea");
  const shift = record(payload.shift, "shift");
  const shiftStart = instant(shift.shiftStart, "shiftStart");
  const shiftEnd = instant(shift.shiftEnd, "shiftEnd");
  requireValue(shiftStart < shiftEnd, "shift bounds");

  // Retain the driver reference and omit name and license number from the projection.
  const snapshot: MissionSnapshot = {
    missionId,
    missionName: string(payload.missionName, "missionName", 100),
    status: payload.status,
    revision: integer(payload.revision, "route-plan revision", 0),
    driver: { driverId: integer(driver.driverId, "driverId") },
    vehicle: {
      vehicleId: integer(vehicle.vehicleId, "vehicleId"),
      plate: string(vehicle.plate, "vehicle plate"),
      model: vehicle.model == null ? null : string(vehicle.model, "vehicle model"),
    },
    serviceArea: {
      serviceAreaId: integer(area.serviceAreaId, "serviceAreaId"),
      serviceAreaName: string(area.serviceAreaName, "service area name"),
      serviceAreaCode: string(area.serviceAreaCode, "service area code"),
      geometryVersion: integer(area.geometryVersion, "geometry version"),
      serviceAreaGeoJson: geometry(area.serviceAreaGeoJson),
    },
    shift: { shiftStart, shiftEnd },
  };
  return {
    eventId,
    eventHash: hash(envelope),
    sourceRevision: integer(envelope.aggregateVersion, "aggregateVersion"),
    occurredAt: new Date(instant(envelope.occurredAtUtc, "occurredAtUtc")),
    snapshotHash: hash(snapshot),
    snapshot,
  };
}
