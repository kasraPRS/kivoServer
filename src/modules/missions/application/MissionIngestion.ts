import type { ImportedMissionEvent } from "../domain/MissionSnapshot.js";

export type IngestionOutcome =
  | "APPLIED"
  | "STALE"
  | "DUPLICATE_REVISION"
  | "DUPLICATE_EVENT"
  | "EVENT_CONFLICT"
  | "REVISION_CONFLICT"
  | "INTEGRATION_DISABLED";

export interface MissionIngestion {
  ingest(ingressKey: string, event: ImportedMissionEvent): Promise<IngestionOutcome>;
}
