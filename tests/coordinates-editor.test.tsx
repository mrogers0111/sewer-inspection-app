import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CoordinatesEditor } from "../src/components/forms/CoordinatesEditor";

test("coordinate editor displays latitude first while preserving longitude-first data and altitude precision", () => {
  const html = renderToStaticMarkup(<CoordinatesEditor id="coords" name="coordinates" label="Coordinates" disabled={false}
    initial={[[-122.99, 45.52, -99.9999972499354], [-87.61, 41.9]]} />);
  expect(html).toContain('name="coordinates" value="-122.99, 45.52, -99.9999972499354\n-87.61, 41.9"');
  expect(html).toContain('id="coords-0-1" type="number" step="any" min="-90" max="90" required="" value="45.52"');
  expect(html).toContain('id="coords-0-0" type="number" step="any" min="-180" max="180" required="" value="-122.99"');
  expect(html).toContain('aria-label="Move point 2 up"');
});

test("empty manhole location stays optional and never silently becomes zero", () => {
  const html = renderToStaticMarkup(<CoordinatesEditor id="location" name="location" label="Manhole location" single disabled={false} />);
  expect(html).toContain('name="location" value=""');
  expect(html).not.toContain('required=""');
  expect(html).not.toContain("Add point");
  expect(html).not.toContain("Altitude");
});
