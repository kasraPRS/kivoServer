import { Router } from "express";
import { DeviceController } from "./DeviceController.js";

export function createDeviceRouter(controller: DeviceController): Router {
  const router = Router();

  router.get("/", controller.getAll);

  router.post("/", controller.create);

  router.get("/code/:deviceCode", controller.getByCode);

  router.get("/:id", controller.getById);

  return router;
}
