import type { Manhole } from "../models/Manhole";

export type MapPoint = [latitude: number, longitude: number];

function point(latitude: unknown, longitude: unknown): MapPoint | undefined {
  if (typeof latitude !== "number" || typeof longitude !== "number" ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return undefined;
  return [latitude, longitude];
}

export function manholeMapPoint(manhole: Pick<Manhole, "lattitude" | "longitude">) {
  // The manhole import contract stores GeoJSON coordinates[0] (longitude)
  // in Lattitude and coordinates[1] (latitude) in Longitude.
  // Convert that stored order to Leaflet's [latitude, longitude].
  return point(manhole.longitude, manhole.lattitude);
}

export function segmentMapPoints(coordinates: number[][]): MapPoint[] | undefined {
  if (coordinates.length < 2) return undefined;
  const result: MapPoint[] = [];
  for (const coordinate of coordinates) {
    // GeoJSON positions use longitude first; Leaflet uses latitude first.
    const position = point(coordinate[1], coordinate[0]);
    if (!position) return undefined;
    result.push(position);
  }
  return result;
}
