import { VihecleBinding } from "../entities/VihecleBining.js";

export interface VihecleBindingRepository {
  create(vihecleBinding: VihecleBinding): Promise<VihecleBinding | null>;

  findById(id: string): Promise<VihecleBinding | null>;

  findByDeviceId(deviceId: string): Promise<VihecleBinding | null>;

  findAll(params?: { skip?: number; take?: number }): Promise<VihecleBinding[]>;
}
