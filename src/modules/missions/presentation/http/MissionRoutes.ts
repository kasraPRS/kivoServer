import { Router } from "express";
import type { TenantAuthorization } from "../../../tenancy/presentation/http/TenantAuthorization.js";
import type { MissionQueries } from "../../application/MissionQueries.js";

const isUuid = (id: string) =>
  /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);

export function createMissionRouter(
  queries: MissionQueries,
  authorize: TenantAuthorization,
) {
  const router = Router({ mergeParams: true });
  const errors = {
    badRequest: { error: "VALIDATION_ERROR" },
    notFound: { error: "MISSION_NOT_FOUND" },
  };

  router.use(async (req, res, next) => {
    const { tenantId } = req.params;
    if (typeof tenantId !== "string" || !isUuid(tenantId)) {
      res.status(400).json(errors.badRequest);
      return;
    }
    const result = await authorize(req, tenantId);
    if (result === "allowed") return next();
    res
      .status(result === "unauthenticated" ? 401 : 403)
      .json({ error: "TENANT_ACCESS_DENIED" });
  });

  router.get<{ tenantId: string }>("/", async (req, res) => {
    console.log(req.params.tenantId);

    const { after, limit = "25" } = req.query;
    if (
      (after !== undefined && (typeof after !== "string" || !isUuid(after))) ||
      typeof limit !== "string" ||
      !/^[1-9]\d?$|^100$/.test(limit)
    ) {
      res.status(400).json(errors.badRequest);
      return;
    }
    const count = Number(limit);
    const rows = await queries.list(req.params.tenantId, after, count + 1);
    const items = rows
      .slice(0, count)
      .map(({ id, externalMissionId, latestRevision, updatedAt }) => ({
        id,
        externalMissionId,
        latestRevision,
        updatedAt,
      }));
    res.json({
      items,
      nextCursor: rows.length > count ? items.at(-1)?.id : null,
    });
  });

  router.get<{ tenantId: string; id: string }>("/:id", async (req, res) => {
    const { tenantId, id } = req.params;

    if (!isUuid(id)) {
      res.status(400).json(errors.badRequest);
      return;
    }
    const row = await queries.current(tenantId, id);
    if (!row) {
      res.status(404).json(errors.notFound);
      return;
    }
    res.json({
      missionId: row.missionId,
      sourceRevision: row.sourceRevision,
      snapshot: row.snapshot,
    });
  });

  router.get<{ tenantId: string; id: string; revision: string }>(
    "/:id/snapshots/:revision",
    async (req, res) => {
      const { tenantId, id, revision } = req.params;
      if (
        !isUuid(id) ||
        !/^[1-9]\d{0,9}$/.test(revision) ||
        Number(revision) > 2147483647
      ) {
        res.status(400).json(errors.badRequest);
        return;
      }
      const row = await queries.snapshot(tenantId, id, Number(revision));
      if (!row) {
        res.status(404).json(errors.notFound);
        return;
      }
      res.json({
        missionId: row.missionId,
        sourceRevision: row.sourceRevision,
        snapshot: row.snapshot,
      });
    },
  );
  return router;
}
