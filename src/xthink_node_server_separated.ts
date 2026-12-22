import express from "express";
import { mkdir, open, readFile } from "node:fs/promises";
import path from "node:path";

const app = express();
app.use(express.json({ limit: "16kb" }));

const dir = path.resolve("data");
const filePath = path.join(dir, "sensor-events.jsonl");

interface BaseSensorRecord {
  schemaVersion: 1;
  eventId: string;
  deviceId: string;
  sensorId: string;
  sequence: number;
  occurredAt: string | null;
  uptimeMs: number;
}

interface VibrationEvent extends BaseSensorRecord {
  eventType: "vibration_detected";
  value: true;
}

interface AccelerationEvent extends BaseSensorRecord {
  eventType: "acceleration_sample";
  acceleration: { x: number; y: number; z: number };
  unit: "g";
}

type SensorEvent = VibrationEvent | AccelerationEvent;

const savedIds = new Set<string>();
let writeQueue: Promise<void> = Promise.resolve();

function normalizeTimestamp(value: unknown): string | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value !== "string") return undefined;

  let normalized = value;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value)) {
    normalized = `${value}Z`;
  }

  if (!normalized.endsWith("Z") || !Number.isFinite(Date.parse(normalized))) {
    return undefined;
  }
  return normalized;
}

function normalizeBaseEvent(e: Record<string, unknown>): BaseSensorRecord | null {
  const occurredAt = normalizeTimestamp(e.occurredAt);
  const valid =
    e.schemaVersion === 1 &&
    typeof e.eventId === "string" && /^[a-zA-Z0-9_-]{1,150}$/.test(e.eventId) &&
    typeof e.deviceId === "string" && e.deviceId.length >= 1 && e.deviceId.length <= 100 &&
    typeof e.sensorId === "string" && e.sensorId.length >= 1 && e.sensorId.length <= 100 &&
    Number.isSafeInteger(e.sequence) && (e.sequence as number) >= 1 &&
    occurredAt !== undefined &&
    Number.isSafeInteger(e.uptimeMs) && (e.uptimeMs as number) >= 0;

  if (!valid) return null;
  return {
    schemaVersion: 1,
    eventId: e.eventId as string,
    deviceId: e.deviceId as string,
    sensorId: e.sensorId as string,
    sequence: e.sequence as number,
    occurredAt,
    uptimeMs: e.uptimeMs as number
  };
}

function normalizeEvent(body: unknown): SensorEvent | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const e = body as Record<string, unknown>;
  const base = normalizeBaseEvent(e);
  if (!base) return null;

  // Existing SW-18010C event format.
  if (e.eventType === "vibration" || e.eventType === "vibration_detected") {
    if (e.value !== 1 && e.value !== true) return null;
    return { ...base, eventType: "vibration_detected", value: true };
  }

  // ADXL345 three-axis acceleration event.
  if (e.eventType === "acceleration_sample") {
    if (!e.acceleration || typeof e.acceleration !== "object" || Array.isArray(e.acceleration)) {
      return null;
    }
    const acceleration = e.acceleration as Record<string, unknown>;
    const { x, y, z } = acceleration;
    const validAxis = (v: unknown): v is number =>
      typeof v === "number" && Number.isFinite(v) && v >= -16 && v <= 16;

    if (!validAxis(x) || !validAxis(y) || !validAxis(z) || e.unit !== "g") return null;
    return {
      ...base,
      eventType: "acceleration_sample",
      acceleration: { x, y, z },
      unit: "g"
    };
  }

  return null;
}

async function main() {
  await mkdir(dir, { recursive: true });

  // Recover event IDs from existing JSONL records after server restart.
  try {
    const content = await readFile(filePath, "utf8");
    for (const line of content.split("\n")) {
      if (!line.trim()) continue;
      try {
        const record = JSON.parse(line);
        if (typeof record.eventId === "string") savedIds.add(record.eventId);
      } catch {
        console.error("Malformed JSONL record found during recovery");
      }
    }
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== "ENOENT") {
      throw error;
    }
  }

  const storage = await open(filePath, "a");

  app.post("/api/v1/events", (req, res) => {
    const event = normalizeEvent(req.body);
    if (!event) {
      return res.status(400).json({
        error: "Invalid event",
        supportedEventTypes: ["vibration", "vibration_detected", "acceleration_sample"],
        expected: {
          common: {
            schemaVersion: 1,
            eventId: "string",
            deviceId: "string",
            sensorId: "string",
            sequence: "positive integer",
            occurredAt: "null, empty string, or UTC timestamp",
            uptimeMs: "non-negative integer"
          },
          vibration: { eventType: "vibration_detected", value: [1, true] },
          acceleration: {
            eventType: "acceleration_sample",
            acceleration: {
              x: "finite number between -16 and 16",
              y: "finite number between -16 and 16",
              z: "finite number between -16 and 16"
            },
            unit: "g"
          }
        }
      });
    }

    // Serialize duplicate checks and writes to avoid races.
    writeQueue = writeQueue.then(async () => {
      try {
        if (savedIds.has(event.eventId)) {
          res.status(200).json({ status: "already_saved", eventId: event.eventId });
          return;
        }

        await storage.writeFile(JSON.stringify(event) + "\n");
        await storage.sync();
        savedIds.add(event.eventId);

        res.status(201).json({
          status: "saved",
          eventId: event.eventId,
          eventType: event.eventType
        });
      } catch (error) {
        console.error("Storage error:", error);
        if (!res.headersSent) res.status(500).json({ error: "Storage failed" });
      }
    });
  });

  app.listen(3000, "0.0.0.0", () => {
    console.log("x-think storage service listening on port 3000");
  });
}

main().catch(console.error);
