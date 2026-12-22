import { randomUUID } from "node:crypto";
import { VihecleBinding } from "../../domain/entities/VihecleBining.js";
import { VihecleBindingRepository } from "../../domain/repositories/VehicleBindingRepository.js";
import { CreateVihecleBindingDto } from "../dto/VihecleBinding.dto.js";

export class CreateVihecleBindingUseCase {
  constructor(
    private readonly vihecleBindingRepository: VihecleBindingRepository,
  ) {}
  async execute(
    input: CreateVihecleBindingDto,
  ): Promise<VihecleBinding | null> {
    const now = new Date();

    const vihecleBinding = VihecleBinding.create({
      id: randomUUID(),
      deviceId: input.device.deviceId,
      externalVehicleId: 0,
      device: input.device,
      createdAt: now,
      updatedAt: now,
    });
    return this.vihecleBindingRepository.create(vihecleBinding);
  }
}
