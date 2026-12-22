import type { Express } from "express";
import type { db } from "../../db.js";
import type { TenantAuthorization } from "../tenancy/presentation/http/TenantAuthorization.js";

import { PrismaMissionRepository } from "./infrastructure/PrismaMissionRepository.js";
import {
  readMissionIngress,
  runMissionConsumer,
} from "./infrastructure/RabbitMissionConsumer.js";
import { createMissionRouter } from "./presentation/http/MissionRoutes.js";

export function configureMissions(
  app: Express,
  database: typeof db,
  signal: AbortSignal,
  authorize?: TenantAuthorization,
): Promise<void> | undefined {
  // Infrastructure dependency
  const repository = new PrismaMissionRepository(database);

  // Register HTTP routes only when authorization is configured.
  if (authorize) {
    app.use(
      "/api/tenants/:tenantId/missions",
      createMissionRouter(repository, authorize),
    );
  }

  const ingress = readMissionIngress(process.env);

  if (!ingress) {
    console.error(
      "[MissionConsumer] Ingress configuration is missing or not verified.",
    );
    return;
  }

  console.log("[MissionConsumer] Configuration loaded:", {
    queue: ingress.queue,
    deadLetterQueue: ingress.deadLetterQueue,
  });

  void runMissionConsumer(
    ingress,
    repository,
    async () =>
      Boolean(
        await database.orm.public.TenantIntegration.first({
          ingressKey: ingress.queue,
          enabled: true,
        }),
      ),
    signal,
  );
}
