import { expect, test } from "bun:test";
import { identifierPreview, importPropertyNames, matchesImportExclusion, matchesImportExclusions, readGeoJson, validateImportGeometry } from "../src/lib/geojson";

const point = { type: "Feature", geometry: { type: "Point", coordinates: [125.6, 10.1] }, properties: { OBJECTID: 1, name: "Dinagat Islands" } };
const line = { type: "Feature", geometry: { type: "LineString", coordinates: [[-122.99234173100139,45.52270996200066,-99.9999972499354],[-122.9925132360014,45.522712224000614,-99.9999972499354]] }, properties: { OBJECTID: 12, name: "Pipe" } };

test("import reads the supplied feature schemas without dropping altitudes or attributes", () => {
  const manholes = readGeoJson(JSON.stringify({ features: [point] }));
  expect(() => validateImportGeometry(manholes, "manholes")).not.toThrow();
  expect(identifierPreview(manholes[0]!, "OBJECTID")).toBe("1");
  expect(importPropertyNames(manholes)).toEqual(["OBJECTID", "name"]);
  const segments = readGeoJson(JSON.stringify({ type: "FeatureCollection", features: [line] }));
  expect(segments[0]!.geometry).toEqual(line.geometry);
  expect(segments[0]!.properties).toEqual(line.properties);
});

test("mapping lists properties from all features and previews selected identifiers", () => {
  const features = readGeoJson(JSON.stringify({ features: [point, { ...point, properties: { code: "MH-2", nested: { enabled: true } } }] }));
  expect(importPropertyNames(features)).toEqual(["OBJECTID", "code", "name", "nested"]);
  expect(identifierPreview(features[1]!, "code")).toBe("MH-2");
  expect(identifierPreview(features[1]!, "OBJECTID")).toBe("Blank (can be assigned later)");
  expect(identifierPreview(features[1]!, "nested")).toBe("Invalid number");
});

test("wrong geometry, malformed JSON, missing properties and empty files fail before submission", () => {
  for (const input of ["not json", "{}", '{"features":[]}', JSON.stringify({ features: [{ ...point, properties: null }] })]) {
    expect(() => readGeoJson(input)).toThrow();
  }
  expect(() => validateImportGeometry(readGeoJson(JSON.stringify({ features: [line] })), "manholes")).toThrow();
  expect(() => readGeoJson(JSON.stringify({ features: Array(10001).fill(point) }))).toThrow("10,000");
});

test("exclusion matches exact scalar text and retains missing keys and different cases", () => {
  const feature = { ...point, type: "Feature" as const, properties: { maintenance_status: "ABANDONED", empty: "", count: 7, active: true, nothing: null, nested: { key: "value" } } };
  expect(matchesImportExclusion(feature, { propertyName: "maintenance_status", value: "ABANDONED" })).toBe(true);
  expect(matchesImportExclusion(feature, { propertyName: "maintenance_status", value: "abandoned" })).toBe(false);
  expect(matchesImportExclusion(feature, { propertyName: "maintenance_status", value: " ABANDONED" })).toBe(false);
  expect(matchesImportExclusion(feature, { propertyName: "missing", value: "" })).toBe(false);
  expect(matchesImportExclusion(feature, { propertyName: "empty", value: "" })).toBe(true);
  expect(matchesImportExclusion(feature, { propertyName: "count", value: "7" })).toBe(true);
  expect(matchesImportExclusion(feature, { propertyName: "active", value: "true" })).toBe(true);
  expect(matchesImportExclusion(feature, { propertyName: "nothing", value: "null" })).toBe(true);
  expect(matchesImportExclusion(feature, { propertyName: "nested", value: '[object Object]' })).toBe(false);
  expect(matchesImportExclusion(feature)).toBe(false);
});

test("excluded features can have invalid geometry without blocking remaining imports", () => {
  const features = readGeoJson(JSON.stringify({ features: [point, { ...point, geometry: null, properties: { maintenance_status: "ABANDONED" } }] }));
  const exclusion = { propertyName: "maintenance_status", value: "ABANDONED" };
  expect(() => validateImportGeometry(features, "manholes", [exclusion])).not.toThrow();
  expect(() => validateImportGeometry(features, "manholes")).toThrow("Feature 2");
});

test("multiple exclusions use OR across keys or values and count overlapping matches once", () => {
  const features = readGeoJson(JSON.stringify({ features: [
    { ...point, geometry: null, properties: { maintenance_status: "ABANDONED", owner: "PRIVATE" } },
    { ...point, geometry: null, properties: { maintenance_status: "RETIRED" } },
    { ...point, geometry: null, properties: { owner: "PRIVATE" } },
    { ...point, properties: { OBJECTID: 4, maintenance_status: "ACTIVE", owner: "PUBLIC" } },
  ] }));
  const rules = [
    { propertyName: "maintenance_status", value: "ABANDONED" },
    { propertyName: "maintenance_status", value: "RETIRED" },
    { propertyName: "owner", value: "PRIVATE" },
    { propertyName: "owner", value: "PRIVATE" },
  ];
  expect(features.filter(feature => matchesImportExclusions(feature, rules))).toHaveLength(3);
  expect(features.filter(feature => matchesImportExclusions(feature, []))).toHaveLength(0);
  expect(() => validateImportGeometry(features, "manholes", rules)).not.toThrow();
  expect(() => validateImportGeometry(features, "manholes", rules.slice(0, 2))).toThrow("Feature 3");
});
