import { expect, test } from "bun:test";
import { formatCoordinates, isCoordinates, parseCoordinates } from "../src/lib/coordinates";

test("coordinates accept ordered finite longitude/latitude pairs", () => {
  expect(isCoordinates([])).toBe(true);
  expect(isCoordinates([[-180, -90], [180, 90], [-87.61, 41.90]])).toBe(true);
  expect(isCoordinates([[-122.99, 45.52, -99.9999972499354]])).toBe(true);
  for (const value of [null, "-87, 41", [1, 2], [[1]], [[1, 2, 3, 4]], [[1, 2, Infinity]], [["1", 2]], [[181, 0]], [[0, -91]], [[NaN, 0]], [[0, Infinity]]]) {
    expect(isCoordinates(value)).toBe(false);
  }
});

test("coordinate text preserves point order and rejects malformed pairs", () => {
  const coordinates = [[-87.61, 41.90], [-87.62, 41.91], [-87.64, 41.92]];
  expect(parseCoordinates(formatCoordinates(coordinates))).toEqual(coordinates);
  expect(parseCoordinates(" \r\n-87.61, 41.90\r\n-87.64, 41.92\n")).toEqual([coordinates[0]!, coordinates[2]!]);
  expect(parseCoordinates("")).toEqual([]);
  expect(parseCoordinates("-122.99,45.52,-99.9999972499354")).toEqual([[-122.99, 45.52, -99.9999972499354]]);
  for (const text of ["1,", ",2", "1,2,3,4", "bad", "181,0", "0,91"]) {
    expect(parseCoordinates(text)).toBeUndefined();
  }
});
