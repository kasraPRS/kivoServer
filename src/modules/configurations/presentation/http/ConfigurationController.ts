import type { Request, Response } from "express";
import { parsePagination, parseUuid } from "../../../../shared/presentation/http/requestValidation.js";
import type { ConfigurationError, ConfigurationRepository, ConnectivitySettings } from "../../domain/repositories/ConfigurationRepository.js";

const errors = {
  DEVICE_NOT_FOUND: { status: 404, message: "Device not found." },
  CONFIGURATION_NOT_FOUND: { status: 404, message: "Configuration not found for this device." },
  CONFIGURATION_VERSION_EXISTS: { status: 409, message: "This device already has that configuration version." },
  CONFIGURATION_DEPLOYED: { status: 409, message: "A deployment references this configuration." },
  WIFI_SECRET_NOT_FOUND: { status: 422, message: "The Wi-Fi password secret does not exist." },
} satisfies Record<ConfigurationError, { status: number; message: string }>;

function sendError(res: Response, error: ConfigurationError): void {
  const { status, message } = errors[error];
  res.status(status).json({ error, message });
}

function invalid(res: Response, message: string): void {
  res.status(400).json({ error: "VALIDATION_ERROR", message });
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function parseConnectivity(body: unknown): ConnectivitySettings | null {
  const connectivity = record(record(body)?.connectivity);
  const wifi = record(connectivity?.wifi);
  const mqtt = record(connectivity?.mqtt);
  const passwordSecretId = parseUuid(wifi?.passwordSecretId);

  if (
    !passwordSecretId ||
    typeof wifi?.ssid !== "string" || !wifi.ssid.trim() || [...wifi.ssid].length > 100 ||
    typeof mqtt?.host !== "string" || !mqtt.host.trim() || [...mqtt.host.trim()].length > 255 ||
    typeof mqtt.port !== "number" || !Number.isInteger(mqtt.port) || mqtt.port < 1 || mqtt.port > 65535 ||
    typeof mqtt.useTls !== "boolean"
  ) {
    return null;
  }

  return {
    wifi: { ssid: wifi.ssid, passwordSecretId },
    mqtt: { host: mqtt.host.trim(), port: mqtt.port, useTls: mqtt.useTls },
  };
}

export class ConfigurationController {
  constructor(private readonly repository: ConfigurationRepository) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const deviceId = parseUuid(req.params.deviceId);
    const version = record(req.body)?.version;
    const settings = parseConnectivity(req.body);
    if (!deviceId || typeof version !== "number" || !Number.isInteger(version) ||
        version < 1 || version > 2_147_483_647 || !settings) {
      return invalid(res, "A device UUID, positive version, and valid Wi-Fi and MQTT settings are required.");
    }

    const result = await this.repository.create(deviceId, version, settings);
    if (typeof result === "string") return sendError(res, result);
    res.status(201).json({ data: result });
  };

  getAll = async (req: Request, res: Response): Promise<void> => {
    const deviceId = parseUuid(req.params.deviceId);
    const pagination = parsePagination(req.query);
    if (!deviceId || !pagination) return invalid(res, "Invalid device ID or pagination parameters.");

    const result = await this.repository.findAll(deviceId, pagination);
    if (typeof result === "string") return sendError(res, result);
    res.json({ data: result, pagination: { ...pagination, count: result.length } });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const deviceId = parseUuid(req.params.deviceId);
    const id = parseUuid(req.params.configurationId);
    if (!deviceId || !id) return invalid(res, "Invalid device or configuration ID.");

    const result = await this.repository.findById(deviceId, id);
    if (!result) return sendError(res, "CONFIGURATION_NOT_FOUND");
    res.json({ data: result });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const deviceId = parseUuid(req.params.deviceId);
    const id = parseUuid(req.params.configurationId);
    const settings = parseConnectivity(req.body);
    if (!deviceId || !id || !settings) {
      return invalid(res, "Device and configuration UUIDs and valid Wi-Fi and MQTT settings are required.");
    }

    const result = await this.repository.update(deviceId, id, settings);
    if (typeof result === "string") return sendError(res, result);
    res.json({ data: result });
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    const deviceId = parseUuid(req.params.deviceId);
    const id = parseUuid(req.params.configurationId);
    if (!deviceId || !id) return invalid(res, "Invalid device or configuration ID.");

    const result = await this.repository.delete(deviceId, id);
    if (result) return sendError(res, result);
    res.status(204).end();
  };
}
