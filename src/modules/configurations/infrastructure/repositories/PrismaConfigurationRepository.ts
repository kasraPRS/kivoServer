import type { db } from "../../../../db.js";
import type { DeviceConfiguration } from "../../domain/entities/DeviceConfiguration.js";
import type { ConfigurationError, ConfigurationRepository, ConnectivitySettings } from "../../domain/repositories/ConfigurationRepository.js";

type Database = typeof db;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type ConfigurationRow = Omit<DeviceConfiguration, "connectivity"> & DeviceConfiguration["connectivity"];

export class PrismaConfigurationRepository implements ConfigurationRepository {
  constructor(private readonly db: Database) {}

  async create(deviceId: string, version: number, settings: ConnectivitySettings) {
    return this.db.transaction(async (tx): Promise<DeviceConfiguration | ConfigurationError> => {
      const models = tx.orm.public;
      const device = await models.Device.where({ id: deviceId }).forKeyShare().first();
      if (!device) return "DEVICE_NOT_FOUND";
      if (!await this.hasWifiSecret(tx, settings.wifi.passwordSecretId)) return "WIFI_SECRET_NOT_FOUND";

      const [configuration] = await models.DeviceConfiguration.createAll(
        [{ deviceId, version }],
        { onConflict: "skip", conflictOn: ["deviceId", "version"] },
      );
      if (!configuration) return "CONFIGURATION_VERSION_EXISTS";

      const wifi = await models.WifiConfiguration.create({ configurationId: configuration.id, ...settings.wifi });
      const mqtt = await models.MqttConfiguration.create({ configurationId: configuration.id, ...settings.mqtt });
      return this.toDomain({ ...configuration, wifi, mqtt });
    });
  }

  async findAll(deviceId: string, { skip, take }: { skip: number; take: number }) {
    const models = this.db.orm.public;
    if (!await models.Device.select("id").first({ id: deviceId })) return "DEVICE_NOT_FOUND" as const;

    const rows = await models.DeviceConfiguration
      .where({ deviceId })
      .orderBy((configuration) => configuration.version.desc())
      .offset(skip)
      .limit(take)
      .include("wifi")
      .include("mqtt")
      .all();
    return rows.map((row) => this.toDomain(row));
  }

  async findById(deviceId: string, id: string) {
    const row = await this.db.orm.public.DeviceConfiguration.include("wifi").include("mqtt").first({ deviceId, id });
    return row ? this.toDomain(row) : null;
  }

  async update(deviceId: string, id: string, settings: ConnectivitySettings) {
    return this.db.transaction(async (tx): Promise<DeviceConfiguration | ConfigurationError> => {
      const models = tx.orm.public;
      const configuration = await models.DeviceConfiguration.where({ deviceId, id }).forUpdate().first();
      if (!configuration) return "CONFIGURATION_NOT_FOUND";
      if (await models.ConfigurationDeployment.first({ configurationId: id })) return "CONFIGURATION_DEPLOYED";
      if (!await this.hasWifiSecret(tx, settings.wifi.passwordSecretId)) return "WIFI_SECRET_NOT_FOUND";

      const wifi = await models.WifiConfiguration.upsert({
        create: { configurationId: id, ...settings.wifi },
        update: settings.wifi,
        conflictOn: { configurationId: id },
      });
      const mqtt = await models.MqttConfiguration.upsert({
        create: { configurationId: id, ...settings.mqtt },
        update: settings.mqtt,
        conflictOn: { configurationId: id },
      });
      return this.toDomain({ ...configuration, wifi, mqtt });
    });
  }

  async delete(deviceId: string, id: string) {
    return this.db.transaction(async (tx): Promise<ConfigurationError | null> => {
      const models = tx.orm.public;
      const configuration = models.DeviceConfiguration.where({ deviceId, id });
      if (!await configuration.forUpdate().first()) return "CONFIGURATION_NOT_FOUND";
      if (await models.ConfigurationDeployment.first({ configurationId: id })) return "CONFIGURATION_DEPLOYED";
      await configuration.delete();
      return null;
    });
  }

  private async hasWifiSecret(tx: Transaction, id: string): Promise<boolean> {
    const secret = await tx.orm.public.ConfigurationSecret
      .where({ id, purpose: "WIFI_PASSWORD" })
      .select("id")
      .forKeyShare()
      .first();
    return secret !== null;
  }

  private toDomain({ id, deviceId, version, createdAt, wifi, mqtt }: ConfigurationRow): DeviceConfiguration {
    return {
      id,
      deviceId,
      version,
      createdAt,
      connectivity: {
        wifi: wifi && { ssid: wifi.ssid, passwordSecretId: wifi.passwordSecretId },
        mqtt: mqtt && { host: mqtt.host, port: mqtt.port, useTls: mqtt.useTls },
      },
    };
  }
}
