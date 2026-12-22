import { z } from "zod";

export const TenantParamsSchema = z.object({
  tenantId: z.string().uuid(),
});

export const MissionIdParamsSchema = TenantParamsSchema.extend({
  id: z.string().uuid(),
});

export const MissionSnapshotParamsSchema = MissionIdParamsSchema.extend({
  revision: z.coerce.number().int().min(1).max(2147483647),
});

export const MissionListQuerySchema = z.object({
  after: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const MissionListItemSchema = z.object({
  id: z.string().uuid(),
  externalMissionId: z.string(),
  latestRevision: z.number().int(),
  updatedAt: z.string().datetime(),
});

export const MissionListResponseSchema = z.object({
  items: z.array(MissionListItemSchema),
  nextCursor: z.string().uuid().nullable(),
});

export const MissionSnapshotResponseSchema = z.object({
  missionId: z.string().uuid(),
  sourceRevision: z.number().int(),
  snapshot: z.record(z.string(), z.unknown()),
});

export const ApiErrorSchema = z.object({
  error: z.string(),
});

// TypeScript types inferred from schemas
export type MissionListQuery = z.infer<typeof MissionListQuerySchema>;

export type MissionSnapshotResponse = z.infer<
  typeof MissionSnapshotResponseSchema
>;
