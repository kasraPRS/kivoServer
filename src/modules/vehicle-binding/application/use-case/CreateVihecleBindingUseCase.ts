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
    if (input.externalVehicleId.trim().length === 0 || input.externalVehicleId.length > 150) {
      throw new Error("External vehicle ID must be a non-empty string of at most 150 characters.");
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
