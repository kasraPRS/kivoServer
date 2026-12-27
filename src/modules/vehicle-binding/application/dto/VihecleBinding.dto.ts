import type { Device } from "../../../devices/domain/entities/Device.js";

export interface CreateVihecleBindingDto {
  externalVehicleId: number;
  device: Device;
}
