interface MissionSummary {
  id: string;
  externalMissionId: string;
  latestRevision: number;
  updatedAt: Date;
}

interface MissionSnapshotView {
  missionId: string;
  sourceRevision: number;
  snapshot: unknown;
}

export interface MissionQueries {
  list(
    tenantId: string,
    after: string | undefined,
    limit: number,
  ): Promise<MissionSummary[]>;
  current(
    tenantId: string,
    missionId: string,
  ): Promise<MissionSnapshotView | null>;
  snapshot(
    tenantId: string,
    missionId: string,
    revision: number,
  ): Promise<MissionSnapshotView | null>;
}
