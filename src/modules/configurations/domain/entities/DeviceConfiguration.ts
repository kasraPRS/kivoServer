import { MqttConfiguration } from "../value-objects/MqttConfiguration.js";
import { WifiConfiguration } from "../value-objects/WifiConfiguration.js";

export interface DeviceConfiguration {
  id: string;

  deviceId: string; // Internal Device UUID

  version: number;

  connectivity: {
    wifi: WifiConfiguration | null;
    mqtt: MqttConfiguration | null;
  };

  createdAt: Date;
}
