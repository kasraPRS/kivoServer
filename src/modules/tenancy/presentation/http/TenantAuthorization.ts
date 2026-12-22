import type { Request } from "express";

/** Supplied only by an approved authentication integration at composition time. */
export type TenantAuthorization = (request: Request, tenantId: string) =>
  Promise<"allowed" | "unauthenticated" | "forbidden">;
