import type { DeviceConfiguration } from "../entities/DeviceConfiguration.js";

export type ConnectivitySettings = {
  [Key in keyof DeviceConfiguration["connectivity"]]: NonNullable<DeviceConfiguration["connectivity"][Key]>;
};

export type ConfigurationError =
  | "DEVICE_NOT_FOUND"
  | "CONFIGURATION_NOT_FOUND"
  | "CONFIGURATION_VERSION_EXISTS"
  | "CONFIGURATION_DEPLOYED"
  | "WIFI_SECRET_NOT_FOUND";

export interface ConfigurationRepository {
  create(deviceId: string, version: number, settings: ConnectivitySettings): Promise<DeviceConfiguration | ConfigurationError>;
  findAll(deviceId: string, page: { skip: number; take: number }): Promise<DeviceConfiguration[] | "DEVICE_NOT_FOUND">;
  findById(deviceId: string, id: string): Promise<DeviceConfiguration | null>;
  update(deviceId: string, id: string, settings: ConnectivitySettings): Promise<DeviceConfiguration | ConfigurationError>;
  delete(deviceId: string, id: string): Promise<ConfigurationError | null>;
}
