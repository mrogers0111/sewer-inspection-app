export const coordinateError = "Enter longitude, latitude coordinates with an optional altitude. Longitude must be -180 to 180 and latitude -90 to 90.";

export function isCoordinates(value: unknown): value is number[][] {
  return Array.isArray(value) && value.every(point =>
    Array.isArray(point) && (point.length === 2 || point.length === 3) &&
    typeof point[0] === "number" && Number.isFinite(point[0]) && Math.abs(point[0]) <= 180 &&
    typeof point[1] === "number" && Number.isFinite(point[1]) && Math.abs(point[1]) <= 90 &&
    (point.length === 2 || (typeof point[2] === "number" && Number.isFinite(point[2]))));
}

export function formatCoordinates(value: number[][]) {
  return value.map(point => point.join(", ")).join("\n");
}

export function parseCoordinates(text: string): number[][] | undefined {
  const points = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line =>
    line.split(",").map(value => value.trim() ? Number(value) : NaN));
  return isCoordinates(points) ? points : undefined;
}
