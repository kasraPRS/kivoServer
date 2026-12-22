export interface MissionSnapshot {
  readonly missionId: string;
  readonly missionName: string;
  readonly status: "Active";
  readonly revision: number;
  readonly driver: { readonly driverId: number };
  readonly vehicle: { readonly vehicleId: number; readonly plate: string; readonly model: string | null };
  readonly serviceArea: {
    readonly serviceAreaId: number;
    readonly serviceAreaName: string;
    readonly serviceAreaCode: string;
    readonly geometryVersion: number;
    readonly serviceAreaGeoJson: {
      readonly type: "Polygon" | "MultiPolygon";
      readonly coordinates: number[][][] | number[][][][];
    };
  };
  readonly shift: { readonly shiftStart: string; readonly shiftEnd: string };
}

export interface ImportedMissionEvent {
  readonly eventId: string;
  readonly eventHash: string;
  readonly occurredAt: Date;
  readonly sourceRevision: number;
  readonly snapshotHash: string;
  readonly snapshot: MissionSnapshot;
}
