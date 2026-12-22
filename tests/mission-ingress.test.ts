import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { EventEmitter, once } from "node:events";
import { test } from "node:test";
import type { ConfirmChannel, ConsumeMessage } from "amqplib";
import express from "express";
import { PrismaMissionRepository } from "../src/modules/missions/infrastructure/PrismaMissionRepository.js";
import {
  ICSCORE_EXCHANGE, ICSCORE_ROUTING_KEY, parseIcscoreMission,
} from "../src/modules/missions/infrastructure/IcscoreMissionMessage.js";
import {
  readMissionIngress, settleMissionDelivery,
} from "../src/modules/missions/infrastructure/RabbitMissionConsumer.js";
import { createMissionRouter } from "../src/modules/missions/presentation/http/MissionRoutes.js";

const missionId = randomUUID();
function envelope(version: number, eventId = randomUUID(), id = missionId) {
  return {
    eventId, eventType: "mission.assignment-completed.v1", schemaVersion: 1,
    producer: "icscore-user-api", aggregateType: "FleetMission", aggregateId: id.replaceAll("-", ""),
    aggregateVersion: version, occurredAtUtc: "2026-12-16T08:00:00Z",
    tenantId: randomUUID(),
    payload: {
      missionId: id, missionName: "Morning fleet", status: "Active", revision: 0,
      driver: { driverId: 1, driverName: "private", licenseNumber: "private" },
      vehicle: { vehicleId: 2, plate: "AB 123", model: null },
      serviceArea: {
        serviceAreaId: 3, serviceAreaName: "Center", serviceAreaCode: "center",
        geometryVersion: 1, serviceAreaGeoJson: { type: "Polygon", coordinates: [[[0,0],[1,1],[0,1],[0,0]]] },
      },
      shift: { shiftStart: "2026-12-16T12:00:00+03:30", shiftEnd: "2026-12-16T14:00:00+03:30" },
    },
  };
}

const parse = (wire: ReturnType<typeof envelope>) => parseIcscoreMission(Buffer.from(JSON.stringify(wire)), wire.eventId);

function delivery() {
  const wire = envelope(2);
  return {
    fields: { exchange: ICSCORE_EXCHANGE, routingKey: ICSCORE_ROUTING_KEY, deliveryTag: 1, redelivered: false, consumerTag: "test" },
    properties: { contentType: "application/json", messageId: wire.eventId },
    content: Buffer.from(JSON.stringify(wire)),
  } as ConsumeMessage;
}

test("ICScore contract normalizes identifiers and time, and validates malformed messages", () => {
  const wire = envelope(2);
  const event = parse(wire);
  assert.equal(event.sourceRevision, 2);
  assert.equal(event.snapshot.revision, 0);
  assert.deepEqual(event.snapshot.driver, { driverId: 1 });
  assert.equal(event.snapshot.shift.shiftStart, "2026-12-16T08:30:00.000Z");
  assert.throws(() => parseIcscoreMission(Buffer.from(JSON.stringify(wire)), randomUUID()), /mismatch/);
  assert.throws(() => parse({ ...wire, schemaVersion: 2 }), /schema version/);
  assert.throws(() => parse({ ...wire, aggregateVersion: 0 }), /aggregateVersion/);
  assert.throws(() => parseIcscoreMission(Buffer.from("[}"), wire.eventId), /invalid JSON/);
  wire.payload.shift.shiftEnd = "2026-02-31T14:00:00Z";
  assert.throws(() => parse(wire), /shiftEnd/);
});

test("broker activation fails closed without a queue-specific attestation", () => {
  assert.equal(readMissionIngress({ KIVO_MISSION_INGRESS_QUEUE: "in", KIVO_VERIFIED_MISSION_INGRESS_QUEUE: "other" }), undefined);
  assert.throws(() => readMissionIngress({ KIVO_MISSION_INGRESS_QUEUE: "in", KIVO_VERIFIED_MISSION_INGRESS_QUEUE: "in" }),
    /Incomplete/);
});

test("ACK follows commit or a confirmed routable DLQ handoff", async () => {
  class FakeChannel extends EventEmitter {
    actions: string[] = [];
    returned = false;
    ack() { this.actions.push("ack"); }
    sendToQueue(queue: string, _body: Buffer, options: { mandatory: boolean },
      callback: (error: Error | null) => void) {
      this.actions.push(queue);
      assert.equal(options.mandatory, true);
      if (this.returned) this.emit("return");
      callback(null);
    }
  }

  const config = { queue: "in", deadLetterQueue: "dlq" };
  const fake = new FakeChannel();
  const channel = fake as unknown as ConfirmChannel;
  const wait = async () => {};
  await settleMissionDelivery(channel, config, delivery(), {
    ingest: async () => { fake.actions.push("commit"); return "APPLIED"; },
  }, wait);
  assert.deepEqual(fake.actions, ["commit", "ack"]);

  fake.actions = [];
  let attempts = 0;
  await settleMissionDelivery(channel, config, delivery(), {
    ingest: async () => { attempts++; throw new Error("database down"); },
  }, wait);
  assert.equal(attempts, 3);
  assert.deepEqual(fake.actions, ["dlq", "ack"]);

  fake.actions = [];
  fake.returned = true;
  await assert.rejects(settleMissionDelivery(channel, config, delivery(), {
    ingest: async () => "REVISION_CONFLICT",
  }, wait), /DLQ delivery failed/);
  assert.deepEqual(fake.actions, ["dlq"]);
});

test("PostgreSQL transactions, concurrency, tenant isolation, read routes and device repository", {
  skip: !process.env.KIVO_TEST_DATABASE_URL,
}, async (t) => {
  const url = new URL(process.env.KIVO_TEST_DATABASE_URL!);
  assert.equal(url.hostname, "127.0.0.1");
  assert.match(url.pathname, /^\/kivo_phase_one_test(?:_\d+)?$/);
  process.env.DATABASE_URL = url.href;
  const { db } = await import("../src/db.js");
  t.after(() => db.close());
  const models = db.orm.public;
  const repository = new PrismaMissionRepository(db);
  const suffix = randomUUID();
  const organization = await models.Organization.create({ key: suffix, name: "Test" });
  const a = await models.Tenant.create({ key: "a", organizationId: organization.id, name: "A" });
  const b = await models.Tenant.create({ key: "b", organizationId: organization.id, name: "B" });
  const external = await models.ExternalSystem.create({ key: suffix, name: "ICScore test" });
  const ingress = `test-${suffix}`;
  const integration = await models.TenantIntegration.create({
    tenantId: a.id, externalSystemId: external.id, ingressKey: ingress, enabled: true,
  });

  const wire = envelope(2);
  const results = await Promise.all([repository.ingest(ingress, parse(wire)), repository.ingest(ingress, parse(wire))]);
  assert.deepEqual(results.sort(), ["APPLIED", "DUPLICATE_EVENT"]);
  assert.equal(await repository.ingest(ingress, parse({ ...wire, aggregateVersion: 3 })), "EVENT_CONFLICT");
  assert.equal(await repository.ingest(ingress, parse(envelope(2))), "DUPLICATE_REVISION");
  const conflict = envelope(2);
  conflict.payload.missionName = "Changed same revision";
  assert.equal(await repository.ingest(ingress, parse(conflict)), "REVISION_CONFLICT");
  assert.equal(await repository.ingest(ingress, parse(conflict)), "REVISION_CONFLICT");
  assert.equal(await repository.ingest(ingress, parse(envelope(1))), "STALE");

  await Promise.all([repository.ingest(ingress, parse(envelope(5))), repository.ingest(ingress, parse(envelope(4)))]);
  const [mission] = await repository.list(a.id, undefined, 10);
  assert.equal(mission.tenantId, a.id);
  assert.equal(mission.latestRevision, 5);
  assert.equal((await repository.current(a.id, mission.id))?.sourceRevision, 5);
  assert.equal((await repository.snapshot(a.id, mission.id, 1))?.sourceRevision, 1);
  assert.deepEqual(await repository.list(a.id, mission.id, 10), []);
  assert.equal(await repository.current(b.id, mission.id), null);
  assert.equal(await repository.snapshot(b.id, mission.id, 5), null);
  assert.equal(await repository.ingest("unknown-ingress", parse(wire)), "INTEGRATION_DISABLED");

  const bad = parse(envelope(1, randomUUID(), randomUUID()));
  await assert.rejects(repository.ingest(ingress, { ...bad, snapshot: { ...bad.snapshot, revision: -1 } }));
  assert.equal(await models.ImportedMission.first({ tenantId: a.id, externalMissionId: bad.snapshot.missionId }), null);
  assert.equal(await models.IntegrationInbox.first({ tenantId: a.id, integrationId: integration.id, eventId: bad.eventId }), null);

  const app = express();
  app.use(express.json());
  app.use("/api/tenants/:tenantId/missions", createMissionRouter(repository,
    async (request, tenantId) => request.get("Authorization") !== "test" ? "unauthenticated" :
      tenantId === a.id ? "allowed" : "forbidden"));
  const { deviceRouter } = await import("../src/modules/devices/devices.module.js");
  const { configurationRouter } = await import("../src/modules/configurations/configurations.module.js");
  app.use("/api/devices", deviceRouter);
  app.use("/api/devices/:deviceId/configurations", configurationRouter);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  const auth = { headers: { Authorization: "test" } };
  const path = `/api/tenants/${a.id}/missions`;
  assert.equal((await fetch(base + path)).status, 401);
  assert.equal((await fetch(`${base}/api/tenants/${b.id}/missions`, auth)).status, 403);
  assert.equal((await fetch(base + path, auth)).status, 200);
  assert.equal((await fetch(`${base}${path}/${mission.id}`, auth)).status, 200);
  assert.equal((await fetch(`${base}${path}/${mission.id}/snapshots/5`, auth)).status, 200);
  assert.equal((await fetch(`${base}${path}/${randomUUID()}`, auth)).status, 404);

  const response = await fetch(`${base}/api/devices`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deviceId: `test-${suffix}`, name: "Test device" }),
  });
  assert.equal(response.status, 201);
  const device = await response.json() as { data: { id: string } };
  assert.equal((await fetch(`${base}/api/devices/${device.data.id}`)).status, 200);
  assert.equal((await fetch(`${base}/api/devices/${device.data.id}/configurations`)).status, 200);
});
