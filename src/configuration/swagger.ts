import { OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { missionRegistry } from "../modules/missions/presentation/http/Mission.openapi.js";
import { deviceRegistry } from "../modules/devices/contracts/Devices.opemapi.js";
import { configurationRegistry } from "../modules/configurations/Contracts/Config.openapi.js";

const generator = new OpenApiGeneratorV3([
  ...missionRegistry.definitions,
  ...deviceRegistry.definitions,
  ...configurationRegistry.definitions,
]);

const config = {
  openapi: "3.0.3",

  info: {
    title: "KIVO API",
    version: "1.0.0",
    description: "KIVO REST API documentation",
  },

  servers: [
    {
      url: "http://localhost:3000",
      description: "Local Development",
    },
  ],
} satisfies Parameters<typeof generator.generateDocument>[0];

export const openApiDocument = generator.generateDocument(config);
