import { Router } from "express";
import type { ConfigurationController } from "./ConfigurationController.js";

export function createConfigurationRouter(
  controller: ConfigurationController,
): Router {
  const router = Router({ mergeParams: true });
  router.get("/", controller.getAll);
  router.post("/", controller.create);
  router.get("/:configurationId", controller.getById);
  router.put("/:configurationId", controller.update);
  router.delete("/:configurationId", controller.delete);
  return router;
}
