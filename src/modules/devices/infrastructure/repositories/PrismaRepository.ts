import type { db } from "../../../../db.js";
import type { DeviceRepository } from "../../domain/repositories/DeviceRepository.js";
import { Device } from "../../domain/entities/Device.js";
import { DeviceStatus } from "../../domain/enums/DeviceStatus.enum.js";

type DeviceCollection = typeof db.orm.public.Device;
type DeviceRow = NonNullable<Awaited<ReturnType<DeviceCollection["first"]>>>;

export class PrismaDeviceRepository implements DeviceRepository {
  constructor(private readonly devices: DeviceCollection) {}

  async create(device: Device): Promise<Device | null> {
    const [row] = await this.devices.createAll(
      [{
        id: device.id,
        deviceId: device.deviceId,
        name: device.name,
        status: device.status,
      }],
      { onConflict: "skip", conflictOn: ["deviceId"] },
    );

    return row ? this.toDomain(row) : null;
  }

  async findById(id: string): Promise<Device | null> {
    const row = await this.devices.first({ id });
    return row ? this.toDomain(row) : null;
  }

  async findByCode(deviceId: string): Promise<Device | null> {
    const row = await this.devices.first({ deviceId });
    return row ? this.toDomain(row) : null;
  }

  async findAll({ skip, take }: { skip?: number; take?: number } = {}): Promise<Device[]> {
    let query = this.devices.orderBy([
      (device) => device.createdAt.desc(),
      (device) => device.id.desc(),
    ]);
    if (skip !== undefined) query = query.offset(skip);
    if (take !== undefined) query = query.limit(take);

    const rows = await query.all();
    return rows.map((row) => this.toDomain(row));
  }

  private toDomain(row: DeviceRow): Device {
    const status = Object.values(DeviceStatus).find((value) => value === row.status);
    if (!status) {
      throw new Error("Unexpected device status in storage.");
    }

    return Device.reconstitute({
      id: row.id,
      deviceId: row.deviceId,
      name: row.name,
      status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
