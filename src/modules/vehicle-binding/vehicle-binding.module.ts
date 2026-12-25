import type { Express } from "express";
import { db } from "../../db.js";
import { PrismaVehicleBindingRepository } from "./infrastructure/PrismaVehicleBindingRepository.js";
import { CreateVihecleBindingUseCase } from "./application/use-case/CreateVihecleBindingUseCase.js";
export function vehicleBingingModule(app: Express, database: typeof db) {}

const vehicleBindingRepository = new PrismaVehicleBindingRepository(
  db.orm.public.DeviceVehicleBinding,
);

const createVihecleBinding = new CreateVihecleBindingUseCase(
  vehicleBindingRepository,
);
