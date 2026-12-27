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
    if (!Number.isSafeInteger(input.externalVehicleId) || input.externalVehicleId <= 0) {
      throw new Error("External vehicle ID must be a positive integer.");
    }
    const now = new Date();

    const vihecleBinding = VihecleBinding.create({
      id: randomUUID(),
      deviceId: input.device.id,
      externalVehicleId: input.externalVehicleId,
      createdAt: now,
      updatedAt: now,
    });
    return this.vihecleBindingRepository.create(vihecleBinding);
  }
}
