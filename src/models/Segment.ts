export type Segment = {
  id: string; projectId: string; number: string; inspectionStatusType: number;
  notes: string; coordinates: number[][]; length: string;
  upstreamManhole: string; downstreamManhole: string;
  properties?: Record<string, string>;
};
export type CreateSegmentInput = Pick<Segment, "number" | "inspectionStatusType" | "notes" | "coordinates"> & Partial<Pick<Segment, "length" | "upstreamManhole" | "downstreamManhole">>;
export type UpdateSegmentInput = Partial<CreateSegmentInput>;
