export type GeoJsonFeature = {
  type: "Feature";
  geometry: unknown;
  properties: Record<string, unknown>;
};

export type GeoJsonImportInput = {
  features: GeoJsonFeature[];
  identifierProperty: string;
  propertyNames: string[];
  lengthProperty?: string;
  upstreamManholeProperty?: string;
  downstreamManholeProperty?: string;
  exclusions?: GeoJsonImportExclusion[];
};

export type GeoJsonImportExclusion = { propertyName: string; value: string };
export type GeoJsonImportResult = { totalCount: number; importedCount: number; skippedCount: number; excludedCount: number };
export type GeoJsonImportKind = "segments" | "manholes";
