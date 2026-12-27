import type { db } from "../../../db.js";
import { VihecleBinding } from "../domain/entities/VihecleBining.js";
import { VihecleBindingRepository } from "../domain/repositories/VehicleBindingRepository.js";

type VehicleBindingCollection = typeof db.orm.public.DeviceVehicleBinding;
type VehicleBindingRow = NonNullable<
  Awaited<ReturnType<VehicleBindingCollection["first"]>>
>;
export class PrismaVehicleBindingRepository implements VihecleBindingRepository {
  constructor(private readonly vehicleBinding: VehicleBindingCollection) {}

  async create(vehicleBinding: VihecleBinding): Promise<VihecleBinding | null> {
    const [row] = await this.vehicleBinding.createAll(
      [
        {
          id: vehicleBinding.id,
          deviceId: vehicleBinding.deviceId,
          externalVehicleId: vehicleBinding.externalVehicleId,
          createdAt: vehicleBinding.createdAt,
          updatedAt: vehicleBinding.updatedAt,
        },
      ],
      { onConflict: "skip", conflictOn: ["deviceId"] },
    );
    return row ? this.toDomain(row) : null;
  }

  async findById(id: string): Promise<VihecleBinding | null> {
    const row = await this.vehicleBinding.first({ id });
    return row ? this.toDomain(row) : null;
  }

  async findByDeviceId(deviceId: string): Promise<VihecleBinding | null> {
    const row = await this.vehicleBinding.first({ deviceId });
    return row ? this.toDomain(row) : null;
  }

  async findAll(params?: {
    skip?: number;
    take?: number;
  }): Promise<VihecleBinding[]> {
    let query = this.vehicleBinding.orderBy([
      (vehicleBinding) => vehicleBinding.createdAt.desc(),
      (vehicleBinding) => vehicleBinding.id.desc(),
      (vehicleBinding) => vehicleBinding.deviceId.desc(),
    ]);
    if (params?.skip !== undefined) query = query.offset(params.skip);
    if (params?.take !== undefined) query = query.limit(params.take);
    const rows = await query.all();
    return rows.map((row) => this.toDomain(row));
  }

  private toDomain(row: VehicleBindingRow): VihecleBinding {
    return VihecleBinding.reconstitute({
      id: row.id,
      deviceId: row.deviceId,
      externalVehicleId: String(row.externalVehicleId),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
