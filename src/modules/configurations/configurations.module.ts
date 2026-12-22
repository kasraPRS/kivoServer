import { db } from "../../db.js";
import { PrismaConfigurationRepository } from "./infrastructure/repositories/PrismaConfigurationRepository.js";
import { ConfigurationController } from "./presentation/http/ConfigurationController.js";
import { createConfigurationRouter } from "./presentation/http/ConfigurationRoutes.js";

const repository = new PrismaConfigurationRepository(db);
const controller = new ConfigurationController(repository);

export const configurationRouter = createConfigurationRouter(controller);
