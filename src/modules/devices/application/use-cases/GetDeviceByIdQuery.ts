import { Device } from "../../domain/entities/Device.js";
import { DeviceRepository } from "../../domain/repositories/DeviceRepository.js";

export class GetDeviceByIdUseCase {
  constructor(private readonly repository: DeviceRepository) {}

  async execute(id: string): Promise<Device | null> {
    return this.repository.findById(id);
  }
}
