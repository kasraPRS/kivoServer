import { Router, type Express } from "express";
import { db } from "../../db.js";
import { PrismaVehicleBindingRepository } from "./infrastructure/PrismavehicleBindingRepository.js";
import { CreateVihecleBindingUseCase } from "./application/use-case/CreateVihecleBindingUseCase.js";
import { PrismaDeviceRepository } from "../devices/infrastructure/repositories/PrismaDeviceRepository.js";

export function vehicleBindingModule(app: Express, database: typeof db): void {
  const vehicleBindingRepository = new PrismaVehicleBindingRepository(
    database.orm.public.DeviceVehicleBinding,
  );
  const deviceRepository = new PrismaDeviceRepository(
    database.orm.public.Device,
  );
  const createBinding = new CreateVihecleBindingUseCase(
    vehicleBindingRepository,
  );
  const router = Router();

  router.post("/", async (req, res, next) => {
    try {
      const { deviceId, externalVehicleId } = req.body as {
        deviceId?: unknown;
        externalVehicleId?: unknown;
      };
      if (
        typeof deviceId !== "string" ||
        typeof externalVehicleId !== "string"
      ) {
        res.status(400).json({ error: "VALIDATION_ERROR" });
        return;
      }
      const device = await deviceRepository.findById(deviceId);
      if (!device) {
        res.status(404).json({ error: "DEVICE_NOT_FOUND" });
        return;
      }
      const binding = await createBinding.execute({
        device,
        externalVehicleId,
      });
      if (!binding) {
        res.status(409).json({ error: "VEHICLE_BINDING_ALREADY_EXISTS" });
        return;
      }
      res.status(201).json(binding);
    } catch (error) {
      next(error);
    }
  });

  router.get("/", async (_req, res, next) => {
    try {
      res.json(await vehicleBindingRepository.findAll());
    } catch (error) {
      next(error);
    }
  });

  router.get("/:deviceId", async (req, res, next) => {
    try {
      const binding = await vehicleBindingRepository.findByDeviceId(
        req.params.deviceId,
      );
      if (!binding) {
        res.status(404).json({ error: "VEHICLE_BINDING_NOT_FOUND" });
        return;
      }
      res.json(binding);
    } catch (error) {
      next(error);
    }
  });

  app.use("/api/vehicle-bindings", router);
}
