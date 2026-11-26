import { expect, test } from "bun:test";
import { readSegmentForm } from "../src/components/segments/SegmentForm";
import { readManholeForm } from "../src/components/manholes/ManholeForm";
import { readSegmentRecordForm } from "../src/components/segment-records/SegmentRecordForm";
import { readManholeRecordForm } from "../src/components/manhole-records/ManholeRecordForm";
import { ApiError } from "../src/lib/api";
import { manholeMapPoint } from "../src/lib/mapCoordinates";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

test("segment form converts coordinate text to ordered pairs and excludes immutable properties", () => {
  const data = form({ number: "S-1", inspectionStatusType: "0", notes: "", coordinates: "-87.61, 41.90\r\n-87.64, 41.92", id: "999", projectId: "888" });
  expect(readSegmentForm(data)).toEqual({ number: "S-1", inspectionStatusType: 0, length: "0", upstreamManhole: "", downstreamManhole: "", notes: "", coordinates: [[-87.61, 41.90], [-87.64, 41.92]] });
  data.set("coordinates", " ");
  expect(readSegmentForm(data).coordinates).toEqual([]);
  data.set("coordinates", "-87.61,");
  try {
    readSegmentForm(data);
    throw new Error("Expected a coordinate field error");
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, fields: { coordinates: expect.any(String) } });
  }
});

test("model forms preserve local dates and decimal precision while converting numeric selections", () => {
  const date = "2024-11-03T01:30:47";
  const manhole = readManholeForm(form({ number: "MH-1", inspectedDate: date, inspectionStatusType: "2" }));
  expect(manhole).not.toHaveProperty("inspectedDate");
  expect(manhole.inspectionStatusType).toBe(2);
  const record = readSegmentRecordForm(form({ dateTime: date, inspectedLength: "99999999.99", directionType: "1", notes: "", userId: "forged-user" }));
  expect(record.dateTime).toBe(date);
  expect(record.inspectedLength).toBe("99999999.99");
  expect(record.directionType).toBe(1);
  expect(record).not.toHaveProperty("userId");
  expect(readManholeRecordForm(form({ dateTime: date, inspectionStatusType: "3", notes: "" })).inspectionStatusType).toBe(3);
});

test("segment form submits decimal length text for authoritative server rounding", () => {
  const data = form({ number: "S-1", inspectionStatusType: "0", notes: "", coordinates: "", length: " 2.675 " });
  expect(readSegmentForm(data).length).toBe("2.675");
  data.set("length", "");
  expect(readSegmentForm(data).length).toBe("0");
});

test("segment form submits optional upstream and downstream manhole numbers and supports clearing", () => {
  const data = form({ number: "S-1", inspectionStatusType: "0", notes: "", coordinates: "", upstreamManhole: " MH-U ", downstreamManhole: "1001" });
  expect(readSegmentForm(data)).toMatchObject({ upstreamManhole: "MH-U", downstreamManhole: "1001" });
  data.set("upstreamManhole", ""); data.set("downstreamManhole", "");
  expect(readSegmentForm(data)).toMatchObject({ upstreamManhole: "", downstreamManhole: "" });
});

test("manhole location edits preserve imported coordinate order and accept zero and boundary positions", () => {
  for (const [longitude, latitude] of [[-122.99, 45.52], [0, 0], [-180, -90], [180, 90]] as const) {
    const result = readManholeForm(form({ number: "MH-1", location: `${longitude}, ${latitude}` }));
    expect(result).toMatchObject({ lattitude: longitude, longitude: latitude });
    expect(manholeMapPoint(result)).toEqual([latitude, longitude]);
  }
  expect(readManholeForm(form({ location: "" }))).not.toHaveProperty("lattitude");
  for (const location of ["1,", "181,0", "0,91", "1,2,3", "1,2\n3,4"]) {
    expect(() => readManholeForm(form({ location }))).toThrow(ApiError);
  }
});
