import { randomUUID } from "node:crypto";
import { DeviceRepository } from "../../domain/repositories/DeviceRepository.js";
import { Device } from "../../domain/entities/Device.js";
import { CreateDeviceRequestDto } from "../dto/Device.dto.js";
import { DeviceStatus } from "../../domain/enums/DeviceStatus.enum.js";

export class CreateDeviceUseCase {
  constructor(private readonly deviceRepository: DeviceRepository) {}

  async execute(input: CreateDeviceRequestDto): Promise<Device | null> {
    const now = new Date();

    const device = Device.create({
      id: randomUUID(),
      deviceId: input.deviceCode,
      name: input.name ?? null,
      status: DeviceStatus.REGISTERED,
      createdAt: now,
      updatedAt: now,
    });

    return this.deviceRepository.create(device);
  }
}
