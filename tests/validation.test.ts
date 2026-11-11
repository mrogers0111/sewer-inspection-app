import { expect, test } from "bun:test";
import { dateTime, parseFields, projects } from "../src/server/schema";
import { formatCoordinates, parseCoordinates } from "../src/lib/coordinates";

test("inspection dates preserve wall-clock time and reject impossible dates and time zones", () => {
  expect(dateTime("2024-02-29T08:15")).toBe("2024-02-29 08:15:00");
  expect(dateTime("2024-11-03T01:30:47")).toBe("2024-11-03 01:30:47");
  expect(dateTime("2025-02-29T08:15")).toBeUndefined();
  expect(dateTime("2025-04-31T08:15")).toBeUndefined();
  expect(dateTime("2025-04-30T24:00")).toBeUndefined();
  expect(dateTime("2025-04-30T08:15:00Z")).toBeUndefined();
});

test("segment coordinates accept ordered geographic pairs and reject malformed values", () => {
  const fields = projects.children![0]!.fields;
  const coordinates = [[-87.61, 41.90], [-87.62, 41.91], [-87.64, 41.92]];
  expect(parseFields(fields, { coordinates }, true)).toEqual({ Coordinates: coordinates });
  expect(parseFields(fields, { coordinates: [] }, true)).toEqual({ Coordinates: [] });
  for (const coordinates of [null, "-87, 41", [1, 2], [[1]], [[1, 2, 3]], [["1", 2]], [[181, 0]], [[0, -91]], [[NaN, 0]], [[0, Infinity]]]) {
    expect(() => parseFields(fields, { coordinates }, true)).toThrow();
  }
  expect(() => parseFields(fields, { startingLongitudeLatitude: "-87, 41", endingLongitudeLatitude: "-88, 42" }, true)).toThrow();
  expect(parseCoordinates(formatCoordinates(coordinates))).toEqual(coordinates);
  expect(parseCoordinates(" \r\n-87.61, 41.90\r\n-87.64, 41.92\n")).toEqual([coordinates[0]!, coordinates[2]!]);
  expect(parseCoordinates("")).toEqual([]);
  for (const text of ["1,", ",2", "1,2,3", "bad", "181,0", "0,91"]) {
    expect(parseCoordinates(text)).toBeUndefined();
  }
});

test("writes reject immutable fields and decimals that the database would round", () => {
  const records = projects.children![0]!.children![0]!;
  expect(() => parseFields(records.fields, { segmentId: 2, userId: crypto.randomUUID() }, true)).toThrow();
  expect(() => parseFields(records.fields, { inspectedLength: "10.001" }, true)).toThrow();
  expect(parseFields(records.fields, { inspectedLength: "99999999.99", directionType: 0 }, true))
    .toEqual({ InspectedLength: "99999999.99", DirectionType: 0 });
});
