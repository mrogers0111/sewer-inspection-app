import { expect, test } from "bun:test";
import { manholeMapPoint, segmentMapPoints } from "../src/lib/mapCoordinates";

test("segment map positions convert GeoJSON longitude/latitude and ignore altitude", () => {
  expect(segmentMapPoints([[-122.99, 45.52, -99], [-122.98, 45.53, -99]]))
    .toEqual([[45.52, -122.99], [45.53, -122.98]]);
});

test("manholes convert the existing import storage order to Leaflet coordinates", () => {
  expect(manholeMapPoint({ lattitude: -122.99, longitude: 45.52 })).toEqual([45.52, -122.99]);
  expect(manholeMapPoint({ lattitude: 125.6, longitude: 10.1 })).toEqual([10.1, 125.6]);
  // Both values can be within latitude range; conversion must not rely on guessing ranges.
  expect(manholeMapPoint({ lattitude: -87.6, longitude: 41.9 })).toEqual([41.9, -87.6]);
  expect(manholeMapPoint({ lattitude: 0, longitude: 0 })).toEqual([0, 0]);
  expect(manholeMapPoint({})).toBeUndefined();
  expect(manholeMapPoint({ lattitude: 181, longitude: 10.1 })).toBeUndefined();
  expect(manholeMapPoint({ lattitude: 125.6, longitude: 91 })).toBeUndefined();
});

test("manholes and segment endpoints from the same GeoJSON position align on the map", () => {
  const position = [-122.99234173100139, 45.52270996200066, -99.9999972499354];
  const line = segmentMapPoints([position, [-122.9925132360014, 45.522712224000614]]);
  expect(manholeMapPoint({ lattitude: position[0], longitude: position[1] })).toEqual(line?.[0]);
});

test("invalid geometry is skipped without drawing a misleading partial segment", () => {
  for (const coordinates of [[], [[1, 2]], [[1, 2], [181, 3]], [[1, 2], [3, 91]], [[1, 2], [3]], [[1, 2], [NaN, 3]]]) {
    expect(segmentMapPoints(coordinates)).toBeUndefined();
  }
  expect(manholeMapPoint({ lattitude: Infinity, longitude: 1 })).toBeUndefined();
});
