export type Manhole = {
  id: string; projectId: string; number: string; inspectionStatusType: number;
  lattitude?: number; longitude?: number; properties?: Record<string, string>;
};
export type CreateManholeInput = Pick<Manhole, "number" | "inspectionStatusType"> & Partial<Pick<Manhole, "lattitude" | "longitude">>;
export type UpdateManholeInput = Partial<CreateManholeInput>;
