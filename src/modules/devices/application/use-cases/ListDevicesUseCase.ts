import { Device } from "../../domain/entities/Device.js";
import { DeviceRepository } from "../../domain/repositories/DeviceRepository.js";

export class ListDevicesUseCase {
  constructor(private readonly repository: DeviceRepository) {}

  async execute(params?: { skip?: number; take?: number }): Promise<Device[]> {
    return this.repository.findAll(params);
  }
}
