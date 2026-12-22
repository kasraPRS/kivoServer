import {
  OpenAPIRegistry,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";

import { z } from "zod";

import {
  TenantParamsSchema,
  MissionIdParamsSchema,
  MissionSnapshotParamsSchema,
  MissionListQuerySchema,
  MissionListResponseSchema,
  MissionSnapshotResponseSchema,
  ApiErrorSchema,
} from "./Mission.schema.js";

extendZodWithOpenApi(z);

export const missionRegistry = new OpenAPIRegistry();

missionRegistry.registerPath({
  method: "get",
  path: "/tenants/{tenantId}/missions",
  tags: ["Missions"],
  summary: "List tenant missions",
  request: {
    params: TenantParamsSchema,
    query: MissionListQuerySchema,
  },
  responses: {
    200: {
      description: "Missions retrieved successfully",
      content: {
        "application/json": {
          schema: MissionListResponseSchema,
        },
      },
    },
    400: {
      description: "Validation error",
      content: {
        "application/json": {
          schema: ApiErrorSchema,
        },
      },
    },
    401: { description: "Unauthenticated" },
    403: { description: "Tenant access denied" },
  },
});

missionRegistry.registerPath({
  method: "get",
  path: "/tenants/{tenantId}/missions/{id}",
  tags: ["Missions"],
  summary: "Get current mission",
  request: {
    params: MissionIdParamsSchema,
  },
  responses: {
    200: {
      description: "Mission snapshot",
      content: {
        "application/json": {
          schema: MissionSnapshotResponseSchema,
        },
      },
    },
    400: { description: "Validation error" },
    401: { description: "Unauthenticated" },
    403: { description: "Tenant access denied" },
    404: { description: "Mission not found" },
  },
});

missionRegistry.registerPath({
  method: "get",
  path: "/tenants/{tenantId}/missions/{id}/snapshots/{revision}",
  tags: ["Missions"],
  summary: "Get historical mission snapshot",
  request: {
    params: MissionSnapshotParamsSchema,
  },
  responses: {
    200: {
      description: "Historical mission snapshot",
      content: {
        "application/json": {
          schema: MissionSnapshotResponseSchema,
        },
      },
    },
    400: { description: "Validation error" },
    401: { description: "Unauthenticated" },
    403: { description: "Tenant access denied" },
    404: { description: "Snapshot not found" },
  },
});
