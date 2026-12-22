import { Device } from "../../../devices/domain/entities/Device.js";

export interface VihecleBindingProp {
  id: string;
  deviceId: string;
  externalVehicleId: number;
  device: Device;
  createdAt: Date;
  updatedAt: Date;
}

export class VihecleBinding {
  static reconstitute(props: VihecleBindingProp): VihecleBinding {
    return new VihecleBinding(props);
  }
  constructor(private readonly props: VihecleBindingProp) {}
  static create(props: VihecleBindingProp): VihecleBinding {
    return new VihecleBinding(props);
  }

  get id(): string {
    return this.props.id;
  }
  get deviceId(): string {
    return this.props.deviceId;
  }
  get externalVehicleId(): number {
    return this.props.externalVehicleId;
  }
  get device(): Device {
    return this.props.device;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
