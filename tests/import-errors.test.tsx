import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ImportErrors } from "../src/components/imports/ImportErrors";
import { readGeoJson } from "../src/lib/geojson";

test("mapping errors show the complete original record using the API's zero-based index", () => {
  const features = readGeoJson(JSON.stringify({ features: [
    { type: "Feature", geometry: null, properties: { status: "ABANDONED", OBJECTID: "excluded" } },
    { type: "Feature", geometry: { type: "Point", coordinates: [125.6, 10.1] }, properties: { OBJECTID: null, name: "<script>bad</script>" } },
  ] }));
  const message = "Feature 2: The identifier must be text or a number with 1 to 100 characters.";
  const html = renderToStaticMarkup(<ImportErrors features={features} fields={{ "features[1]": message }} />);
  expect(html).toContain(message);
  expect(html).toContain("Source record (Feature 2)");
  expect(html).toContain("125.6");
  expect(html).toContain("&quot;OBJECTID&quot;: null");
  expect(html).toContain("&lt;script&gt;bad&lt;/script&gt;");
  expect(html).not.toContain("excluded");
  expect(html).toContain("<details open");
});

test("general or unresolvable errors keep their message without showing an unrelated record", () => {
  const html = renderToStaticMarkup(<ImportErrors features={[]} fields={{ identifierProperty: "Choose a property", "features[99]": "Missing identifier" }} />);
  expect(html).toContain("Choose a property");
  expect(html).toContain("Missing identifier");
  expect(html).not.toContain("Source record");
  expect(renderToStaticMarkup(<ImportErrors features={[]} fields={{}} />)).toBe("");
});

test("database failures display write progress, the database reason, and the rejected source record", () => {
  const features = readGeoJson(JSON.stringify({ features: [
    { type: "Feature", geometry: { type: "Point", coordinates: [1, 2] }, properties: { OBJECTID: "MH-7" } },
  ] }));
  const html = renderToStaticMarkup(<ImportErrors features={features} fields={{
    importProgress: "Database acknowledged 1 inserted record(s) out of 2 attempted; 1 record(s) rejected.",
    "features[0]": "Feature 1: MongoDB code 11000 (DuplicateKey): E11000 duplicate key error index: Project_Number",
    writeConcern: "Write durability could not be confirmed.",
  }} />);
  expect(html).toContain("Import progress:");
  expect(html).toContain("1 inserted record(s)");
  expect(html).toContain("MongoDB code 11000");
  expect(html).toContain("Project_Number");
  expect(html).toContain("MH-7");
  expect(html).toContain("Write confirmation:");
});
