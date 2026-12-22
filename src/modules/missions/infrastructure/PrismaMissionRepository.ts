import {
  lockTenantIntegration,
  type Database,
} from "../../tenancy/infrastructure/PrismaTenantIntegration.js";
import type {
  IngestionOutcome,
  MissionIngestion,
} from "../application/MissionIngestion.js";
import type { MissionQueries } from "../application/MissionQueries.js";
import type { ImportedMissionEvent } from "../domain/MissionSnapshot.js";

export class PrismaMissionRepository
  implements MissionIngestion, MissionQueries
{
  constructor(private readonly db: Database) {}

  ingest(
    ingressKey: string,
    event: ImportedMissionEvent,
  ): Promise<IngestionOutcome> {
    return this.db.transaction(async (tx): Promise<IngestionOutcome> => {
      // Serialize intake per trusted integration, including the first event for a mission.
      const integration = await lockTenantIntegration(tx, ingressKey);
      if (!integration) return "INTEGRATION_DISABLED";

      const models = tx.orm.public;
      const scope = {
        tenantId: integration.tenantId,
        integrationId: integration.id,
      };
      const {
        eventId,
        eventHash,
        sourceRevision,
        snapshot,
        snapshotHash,
        occurredAt,
      } = event;
      const previousEvent = await models.IntegrationInbox.first({
        ...scope,
        eventId,
      });
      if (previousEvent) {
        if (previousEvent.eventHash !== eventHash) return "EVENT_CONFLICT";
        // An earlier reject may be redelivered if the DLQ handoff failed.
        return previousEvent.outcome === "REVISION_CONFLICT"
          ? "REVISION_CONFLICT"
          : "DUPLICATE_EVENT";
      }

      const missionKey = { ...scope, externalMissionId: snapshot.missionId };
      let mission = await models.ImportedMission.first(missionKey);
      if (!mission) {
        mission = await models.ImportedMission.create({
          ...missionKey,
          latestRevision: sourceRevision,
        });
      }

      const revisionKey = {
        tenantId: scope.tenantId,
        missionId: mission.id,
        sourceRevision,
      };
      const existing = await models.MissionSnapshot.first(revisionKey);
      let outcome:
        "APPLIED" | "STALE" | "DUPLICATE_REVISION" | "REVISION_CONFLICT";
      if (existing) {
        outcome =
          existing.snapshotHash === snapshotHash
            ? "DUPLICATE_REVISION"
            : "REVISION_CONFLICT";
      } else {
        outcome = sourceRevision < mission.latestRevision ? "STALE" : "APPLIED";
        await models.MissionSnapshot.create({
          ...revisionKey,
          routePlanRevision: snapshot.revision,
          occurredAt,
          shiftStart: new Date(snapshot.shift.shiftStart),
          shiftEnd: new Date(snapshot.shift.shiftEnd),
          snapshotHash,
          snapshot: { ...snapshot },
        });
        if (sourceRevision > mission.latestRevision) {
          await models.ImportedMission.where({
            tenantId: scope.tenantId,
            id: mission.id,
          }).update({ latestRevision: sourceRevision, updatedAt: new Date() });
        }
      }
      await models.IntegrationInbox.create({
        ...scope,
        eventId,
        eventHash,
        outcome,
      });
      return outcome;
    });
  }

  async list(tenantId: string, after: string | undefined, limit: number) {
    let query = this.db.orm.public.ImportedMission.where({ tenantId });
    if (after) query = query.where((mission) => mission.id.gt(after));
    return query
      .orderBy([(mission) => mission.id.asc()])
      .limit(limit)
      .all();
  }

  async current(tenantId: string, missionId: string) {
    const mission = await this.db.orm.public.ImportedMission.first({
      tenantId,
      id: missionId,
    });
    if (!mission) return null;
    return this.snapshot(tenantId, missionId, mission.latestRevision);
  }

  async snapshot(tenantId: string, missionId: string, sourceRevision: number) {
    return this.db.orm.public.MissionSnapshot.first({
      tenantId,
      missionId,
      sourceRevision,
    });
  }
}
