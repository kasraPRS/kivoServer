import { Device } from "../entities/Device.js";

export interface DeviceRepository {
  create(device: Device): Promise<Device | null>;

  findById(id: string): Promise<Device | null>;

  findByCode(deviceCode: string): Promise<Device | null>;

  findAll(params?: { skip?: number; take?: number }): Promise<Device[]>;
}
