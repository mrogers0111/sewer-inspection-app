import type { GeoJsonFeature, GeoJsonImportExclusion, GeoJsonImportKind } from "../models/GeoJsonImport";

export const maxImportFileSize = 10 * 1024 * 1024;
export const maxImportFeatures = 10_000;

export function readGeoJson(source: string): GeoJsonFeature[] {
  let data: unknown;
  try { data = JSON.parse(source); } catch { throw new Error("Choose a valid JSON or GeoJSON file."); }
  if (!data || typeof data !== "object" || !("features" in data) || !Array.isArray(data.features) || !data.features.length) {
    throw new Error("The file must contain a non-empty features array.");
  }
  if (data.features.length > maxImportFeatures) throw new Error("Import up to 10,000 features at a time.");
  for (const [index, value] of data.features.entries()) {
    if (!value || value.type !== "Feature" ||
        !value.properties || typeof value.properties !== "object" || Array.isArray(value.properties)) {
      throw new Error(`Feature ${index + 1} must be a Feature with a properties object.`);
    }
  }
  return data.features as GeoJsonFeature[];
}

export function matchesImportExclusion(feature: GeoJsonFeature, exclusion?: GeoJsonImportExclusion) {
  if (!exclusion || !Object.hasOwn(feature.properties, exclusion.propertyName)) return false;
  return scalarText(feature.properties[exclusion.propertyName]) === exclusion.value;
}

export function matchesImportExclusions(feature: GeoJsonFeature, exclusions: readonly GeoJsonImportExclusion[] = []) {
  return exclusions.some(exclusion => matchesImportExclusion(feature, exclusion));
}

function scalarText(value: unknown): string | undefined {
  return value === null || typeof value === "string" || typeof value === "boolean" || typeof value === "number" && Number.isFinite(value)
    ? String(value) : undefined;
}

export function importPropertyValues(features: GeoJsonFeature[], key: string) {
  const values = features.filter(feature => Object.hasOwn(feature.properties, key))
    .map(feature => scalarText(feature.properties[key])).filter((value): value is string => value !== undefined);
  return [...new Set(values)].sort();
}

export function validateImportGeometry(features: GeoJsonFeature[], kind: GeoJsonImportKind, exclusions: readonly GeoJsonImportExclusion[] = []) {
  const shape = kind === "manholes" ? "Point" : "LineString";
  for (const [index, feature] of features.entries()) {
    if (matchesImportExclusions(feature, exclusions)) continue;
    const geometry = feature.geometry;
    if (!geometry || typeof geometry !== "object" || !("type" in geometry) || geometry.type !== shape) {
      throw new Error(`Feature ${index + 1} must have ${shape} geometry.`);
    }
  }
}

export function importPropertyNames(features: GeoJsonFeature[]) {
  return [...new Set(features.flatMap(feature => Object.keys(feature.properties)))].sort();
}

export function identifierPreview(feature: GeoJsonFeature, key: string) {
  const value = Object.hasOwn(feature.properties, key) ? feature.properties[key] : undefined;
  if (value == null || typeof value === "string" && !value.trim()) return "Blank (can be assigned later)";
  return typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "Invalid number";
}
