import { DeviceResponseDto } from "../../application/dto/Device.dto.js";
import { Device } from "../../domain/entities/Device.js";

export class DeviceResponseMapper {
  static toDto(device: Device): DeviceResponseDto {
    return {
      id: device.id,
      deviceCode: device.deviceId,
      name: device.name,
      status: device.status,
      createdAt: device.createdAt.toISOString(),
      updatedAt: device.updatedAt.toISOString(),
    };
  }
}
