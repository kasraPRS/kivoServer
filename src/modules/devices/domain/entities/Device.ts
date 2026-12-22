import { DeviceStatus } from "../enums/DeviceStatus.enum.js";

export interface DeviceProps {
  id: string;
  deviceId: string;
  name: string | null;
  status: DeviceStatus;
  createdAt: Date;
  updatedAt: Date;
}

export class Device {
  static reconstitute(props: DeviceProps): Device {
    return new Device(props);
  }

  private constructor(private readonly props: DeviceProps) {}

  static create(props: DeviceProps): Device {
    return new Device(props);
  }

  get id(): string {
    return this.props.id;
  }

  get deviceId(): string {
    return this.props.deviceId;
  }

  get name(): string | null {
    return this.props.name;
  }

  get status(): DeviceStatus {
    return this.props.status;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
