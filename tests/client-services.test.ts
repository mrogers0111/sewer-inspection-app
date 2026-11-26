import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { ProjectService } from "../src/services/ProjectService";
import { SegmentService } from "../src/services/SegmentService";
import { ManholeService } from "../src/services/ManholeService";
import { SegmentRecordService } from "../src/services/SegmentRecordService";
import { ManholeRecordService } from "../src/services/ManholeRecordService";
import { JettingService } from "../src/services/JettingService";
import { OrganizationService } from "../src/services/OrganizationService";
import { UserService } from "../src/services/UserService";
import { ApiError } from "../src/lib/api";

const scope = { organizationId: "org / one", projectId: "507f1f77bcf86cd799439012", segmentId: "507f1f77bcf86cd799439034", manholeId: "507f1f77bcf86cd799439056" };
const base = "/api/organizations/org%20%2F%20one/projects";
const calls: { url: string; method: string; body: unknown; signal?: AbortSignal | null }[] = [];
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, "fetch">>;
let response: Response;

beforeEach(() => {
  calls.length = 0;
  response = Response.json({ id: "507f1f77bcf86cd799439001" });
  const mockFetch: typeof fetch = Object.assign(async (input: Parameters<typeof fetch>[0], options?: Parameters<typeof fetch>[1]) => {
    calls.push({ url: String(input), method: options?.method ?? "GET", body: options?.body ? JSON.parse(String(options.body)) : undefined, signal: options?.signal });
    return response.clone();
  }, { preconnect: fetch.preconnect });
  fetchSpy = spyOn(globalThis, "fetch").mockImplementation(mockFetch);
});
afterEach(() => fetchSpy.mockRestore());

test("entity clients build nested collection URLs and forward cancellation", async () => {
  const signal = new AbortController().signal;
  await ProjectService.list(scope, 3, signal);
  await SegmentService.list(scope, signal);
  await ManholeService.list(scope, signal);
  await SegmentRecordService.list(scope, signal);
  await ManholeRecordService.list(scope, signal);
  await JettingService.list(scope, signal);
  await OrganizationService.list(signal);
  expect(calls.map(call => call.url)).toEqual([
    `${base}?page=3`, `${base}/${scope.projectId}/segments`, `${base}/${scope.projectId}/manholes`,
    `${base}/${scope.projectId}/segments/${scope.segmentId}/records`, `${base}/${scope.projectId}/manholes/${scope.manholeId}/records`,
    `${base}/${scope.projectId}/segments/${scope.segmentId}/jettings`, "/api/organizations",
  ]);
  expect(calls.every(call => call.method === "GET" && call.signal === signal)).toBe(true);
});

test("entity clients send typed create payloads to their own endpoints", async () => {
  const project = { number: "P-1", name: "Main" };
  const segment = { number: "S-1", notes: "", inspectionStatusType: 0, coordinates: [[-87, 41], [-88, 42]] };
  const manhole = { number: "MH-1", inspectionStatusType: 0 };
  const segmentRecord = { dateTime: "2024-02-29T10:00:00", inspectedLength: "12.50", directionType: 0, notes: "" };
  const manholeRecord = { dateTime: "2024-02-29T10:00:00", inspectionStatusType: 1, notes: "Reviewed" };
  const signal = new AbortController().signal;
  await ProjectService.create(scope, project, signal);
  await SegmentService.create(scope, segment, signal);
  await ManholeService.create(scope, manhole, signal);
  await SegmentRecordService.create(scope, segmentRecord, signal);
  await ManholeRecordService.create(scope, manholeRecord, signal);
  expect(calls.map(call => [call.url, call.body])).toEqual([
    [base, project], [`${base}/${scope.projectId}/segments`, segment], [`${base}/${scope.projectId}/manholes`, manhole],
    [`${base}/${scope.projectId}/segments/${scope.segmentId}/records`, segmentRecord], [`${base}/${scope.projectId}/manholes/${scope.manholeId}/records`, manholeRecord],
  ]);
  expect(calls.every(call => call.method === "POST" && call.signal === signal)).toBe(true);
});

test("resource reads, patches, and deletes use item URLs and preserve partial payloads", async () => {
  const signal = new AbortController().signal;
  for (const service of [ProjectService, SegmentService, ManholeService, SegmentRecordService, ManholeRecordService]) {
    await service.get(scope, "507f1f77bcf86cd799439099", signal);
    await service.update(scope, "507f1f77bcf86cd799439099", {}, signal);
    response = new Response(null, { status: 204 });
    expect(await service.delete(scope, "507f1f77bcf86cd799439099", signal)).toBeUndefined();
    response = Response.json({ id: "507f1f77bcf86cd799439099" });
  }
  const paths = [base, `${base}/${scope.projectId}/segments`, `${base}/${scope.projectId}/manholes`, `${base}/${scope.projectId}/segments/${scope.segmentId}/records`, `${base}/${scope.projectId}/manholes/${scope.manholeId}/records`];
  expect(calls.map(call => [call.url, call.method, call.body])).toEqual(paths.flatMap(path => [
    [`${path}/507f1f77bcf86cd799439099`, "GET", undefined], [`${path}/507f1f77bcf86cd799439099`, "PATCH", {}], [`${path}/507f1f77bcf86cd799439099`, "DELETE", undefined],
  ]));
  expect(calls.every(call => call.signal === signal)).toBe(true);
});

test("user client owns authentication endpoints and preserves API errors", async () => {
  const data = { email: "user@example.test", password: "test-password" };
  const signal = new AbortController().signal;
  await UserService.getCurrentUser(signal);
  await UserService.register({ ...data, confirmPassword: data.password }, signal);
  await UserService.login(data, signal);
  response = new Response(null, { status: 204 });
  await UserService.logout(signal);
  expect(calls.map(call => [call.url, call.method])).toEqual([
    ["/api/auth/session", "GET"], ["/api/auth/register", "POST"], ["/api/auth/login", "POST"], ["/api/auth/logout", "POST"],
  ]);
  expect(calls.every(call => call.signal === signal)).toBe(true);
  response = Response.json({ message: "Check the highlighted fields.", fields: { email: "Invalid email" } }, { status: 400 });
  try {
    await UserService.register({ ...data, confirmPassword: data.password });
    throw new Error("Expected validation error");
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, fields: { email: "Invalid email" } });
  }
  // Auth failures should not dispatch the browser-wide expired-session event.
  response = Response.json({ message: "Email or password is incorrect." }, { status: 401 });
  await expect(UserService.login(data)).rejects.toMatchObject({ status: 401 });
});

test(".NET problem details and validation fields remain readable in forms", async () => {
  response = Response.json({ title: "One or more validation errors occurred.", errors: { Name: ["Name is required."] } }, { status: 400 });
  const error = await ProjectService.create(scope, { name: "", number: "P-1" }).then(() => null, error => error);
  expect(error).toMatchObject({ status: 400, message: "One or more validation errors occurred.", fields: { name: "Name is required." } });
  response = Response.json({ detail: "Email is already in use." }, { status: 409 });
  const conflict = await UserService.register({ email: "user@example.test", password: "password", confirmPassword: "password" }).then(() => null, error => error);
  expect(conflict.message).toBe("Email is already in use.");
});

test("import clients send the selected identifier and attribute mapping to the scoped import endpoint", async () => {
  const input = { identifierProperty: "OBJECTID", propertyNames: ["name"], features: [], exclusions: [{ propertyName: "maintenance_status", value: "ABANDONED" }, { propertyName: "maintenance_status", value: "RETIRED" }] };
  const signal = new AbortController().signal;
  await SegmentService.importGeoJson(scope, input, signal);
  await ManholeService.importGeoJson(scope, input, signal);
  expect(calls.map(call => [call.url, call.method, call.body])).toEqual([
    [`${base}/${scope.projectId}/segments/import`, "POST", input],
    [`${base}/${scope.projectId}/manholes/import`, "POST", input],
  ]);
  expect(calls.every(call => call.signal === signal)).toBe(true);
});

test("segment length is optional on import and editable through the segment client", async () => {
  const input = { features: [], identifierProperty: "OBJECTID", propertyNames: [], lengthProperty: "GIS_LENGTH", upstreamManholeProperty: "FROM_MH", downstreamManholeProperty: "TO_MH" };
  await SegmentService.importGeoJson(scope, input);
  await SegmentService.update(scope, "507f1f77bcf86cd799439099", { length: "2.675" });
  expect(calls[0]?.body).toEqual(input);
  expect(calls[1]?.body).toEqual({ length: "2.675" });
});

test("clear clients send typed project number confirmation to the backend without comparing or trimming it", async () => {
  const id = "507f1f77bcf86cd799439099";
  const input = { projectNumber: " P-100 " };
  const signal = new AbortController().signal;
  await ProjectService.clearSegments(scope, id, input, signal);
  await ProjectService.clearManholes(scope, id, input, signal);
  expect(calls.map(call => [call.url, call.method, call.body])).toEqual([
    [`${base}/${id}/clear-segments`, "POST", input],
    [`${base}/${id}/clear-manholes`, "POST", input],
  ]);
  expect(calls.every(call => call.signal === signal)).toBe(true);
});
