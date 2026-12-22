import { Device } from "../../domain/entities/Device.js";
import { DeviceRepository } from "../../domain/repositories/DeviceRepository.js";

export class GetDeviceByCodeUseCase {
  constructor(private readonly repository: DeviceRepository) {}

  async execute(deviceCode: string): Promise<Device | null> {
    return this.repository.findByCode(deviceCode);
  }
}
