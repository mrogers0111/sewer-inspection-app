import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Db, MongoClient } from "mongodb";
import { connectDatabase, databaseName, initializeDatabase, nextId, type Row } from "../src/server/database";
import type { Jetting, Manhole, ManholeRecord, Organization, Project, ProjectPage, Segment, SegmentRecord, User } from "../src/domain";
import { createApi } from "../src/server/api";

describe.skipIf(!Bun.env.TEST_MONGODB_URI)("MongoDB API", () => {
  let db: Db;
  let client: MongoClient;
  let server: ReturnType<typeof Bun.serve>;
  const users = new Set<string>();
  const organizations = new Set<string>();
  const tag = crypto.randomUUID().slice(0, 8);
  const email = `legacy-${tag}@example.test`;
  const freshEmail = `fresh-${tag}@example.test`;
  const password = "inspection-test-password";
  const legacyUserId = crypto.randomUUID();
  const orgId = crypto.randomUUID();
  const conflictOrgId = crypto.randomUUID();
  const date = "2024-11-03T01:30:47";

  beforeAll(async () => {
    const name = Bun.env.TEST_MONGODB_DATABASE;
    if (!name || !/^(test|qa)_/i.test(name) || name === databaseName()) {
      throw new Error("TEST_MONGODB_DATABASE must be a separate disposable database named test_* or qa_*.");
    }
    ({ client, db } = await connectDatabase(Bun.env.TEST_MONGODB_URI, name));
    await initializeDatabase(db);

    // Seed imported legacy password hashes and inspection data.
    const oldHash = new Bun.CryptoHasher("sha256").update(password).digest("hex").toUpperCase();
    await db.collection<Row>("Users").insertOne({ _id: legacyUserId, Email: email, Password: oldHash });
    users.add(email);
    await db.collection<Row>("Organizations").insertMany([
      { _id: orgId, Name: "Legacy organization " + tag },
      { _id: conflictOrgId, Name: `conflict-${tag}@example.test's Organization` },
    ]);
    organizations.add(orgId);
    organizations.add(conflictOrgId);
    await db.collection("UserOrganizations").insertOne({ UserId: legacyUserId, OrganizationId: orgId });
    const projectId = await nextId(db, "Projects");
    const segmentId = await nextId(db, "Segments");
    await db.collection<Row>("Projects").insertOne({ _id: projectId, Number: "P-LEGACY", Name: "Existing project", OrganizationId: orgId });
    await db.collection<Row>("Segments").insertOne({ _id: segmentId, ProjectId: projectId, InspectionStatusType: 3,
      Number: "S-LEGACY", Notes: "Existing notes", Coordinates: [[-87.60, 41.89], [-87.62, 41.91]] });
    await db.collection<Row>("Jettings").insertOne({ _id: await nextId(db, "Jettings"), SegmentId: segmentId,
      DateTime: "2024-11-03 01:30:47", NumberOfTimesJetted: 2, LengthJetted: "108.40", Notes: "Existing jetting", UserId: legacyUserId });
    await initializeDatabase(db);

    server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: createApi(db) });
  });

  afterAll(async () => {
    if (server) await server.stop(true);
    if (!db) return;
    // Remove only this run's fixtures, never drop a developer's database.
    const projects = await db.collection<Row>("Projects").find({ OrganizationId: { $in: [...organizations] } }).toArray();
    const projectIds = projects.map(row => row._id);
    const segments = await db.collection<Row>("Segments").find({ ProjectId: { $in: projectIds } }).toArray();
    const manholes = await db.collection<Row>("Manholes").find({ ProjectId: { $in: projectIds } }).toArray();
    for (const name of ["SegmentRecords", "Jettings"]) await db.collection(name).deleteMany({ SegmentId: { $in: segments.map(row => row._id) } });
    await db.collection("ManholeRecords").deleteMany({ ManholeId: { $in: manholes.map(row => row._id) } });
    for (const name of ["Segments", "Manholes"]) await db.collection(name).deleteMany({ ProjectId: { $in: projectIds } });
    await db.collection("Projects").deleteMany({ OrganizationId: { $in: [...organizations] } });
    const accounts = await db.collection<Row>("Users").find({ Email: { $in: [...users] } }).toArray();
    await db.collection("BunSessions").deleteMany({ UserId: { $in: accounts.map(row => row._id) } });
    await db.collection("UserOrganizations").deleteMany({ OrganizationId: { $in: [...organizations] } });
    await db.collection<Row>("Organizations").deleteMany({ _id: { $in: [...organizations] } });
    await db.collection("Users").deleteMany({ Email: { $in: [...users] } });
    await client.close();
  });

  async function request<T>(path: string, status: number, options: {
    method?: string; cookie?: string; body?: unknown; origin?: string;
  } = {}) {
    const { method = "GET", cookie, body, origin = server.url.origin } = options;
    const response = await fetch(new URL("/api" + path, server.url), {
      method,
      headers: {
        ...(method !== "GET" && { Origin: origin }),
        ...(cookie && { Cookie: cookie }),
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = response.status === 204 ? undefined : await response.json();
    expect(response.status, `${method} ${path} ${JSON.stringify(data)}`).toBe(status);
    return { data: data as T, response, cookie: response.headers.get("Set-Cookie")?.split(";")[0] };
  }

  test("preserves legacy accounts and data, enforces membership, and completes the inspection lifecycle", async () => {
    await request("/missing", 404);
    await request("/organizations", 401);
    await request("/auth/register", 403, { method: "POST", origin: "https://example.test", body: {} });

    const conflict = `conflict-${tag}@example.test`;
    await request("/auth/register", 409, { method: "POST", body: { email: conflict, password, confirmPassword: password } });
    expect(await db.collection("Users").countDocuments({ Email: conflict })).toBe(0);
    await request("/auth/register", 201, { method: "POST", body: { email: freshEmail, password, confirmPassword: password } });
    users.add(freshEmail);
    await request("/auth/register", 409, { method: "POST", body: { email: freshEmail.toUpperCase(), password, confirmPassword: password } });
    const freshRow = (await db.collection<Row>("Organizations").findOne({ Name: freshEmail + "'s Organization" }))!;
    const freshOrg = { id: String(freshRow._id) };
    organizations.add(freshOrg.id);
    const fresh = await request<User>("/auth/login", 200, { method: "POST", body: { email: freshEmail, password } });
    const otherCookie = fresh.cookie!;
    const otherBase = `/organizations/${freshOrg.id}/projects`;

    await request("/auth/login", 401, { method: "POST", body: { email, password: "wrong-password" } });
    const login = await request<User>("/auth/login", 200, { method: "POST", body: { email, password } });
    expect(login.data).toEqual({ id: legacyUserId, email });
    expect(login.response.headers.get("Set-Cookie")).toMatch(/HttpOnly/i);
    expect(login.response.headers.get("Set-Cookie")).toMatch(/SameSite=Lax/i);
    expect(login.response.headers.get("Set-Cookie")).toMatch(/Max-Age=900/i);
    const cookie = login.cookie!;
    await request("/auth/login", 200, { method: "POST", body: { email: email.toUpperCase(), password } });
    const account = (await db.collection<Row>("Users").findOne({ _id: legacyUserId }))!;
    const upgraded = { hash: account.Password };
    expect(upgraded.hash).toStartWith("$argon2id$");
    expect(await Bun.password.verify(password, upgraded.hash)).toBe(true);
    const { data: orgs } = await request<Organization[]>("/organizations", 200, { cookie });
    expect(orgs.map(({ id }) => id)).toEqual([orgId]);
    const base = `/organizations/${orgId}/projects`;
    const { data: original } = await request<ProjectPage>(base, 200, { cookie });
    const oldPath = `${base}/${original.items[0]!.id}`;
    const { data: legacySegments } = await request<Segment[]>(oldPath + "/segments", 200, { cookie });
    const legacySegment = legacySegments[0]!;
    expect(legacySegment).toMatchObject({ inspectionStatusType: 3, coordinates: [[-87.60, 41.89], [-87.62, 41.91]], number: "S-LEGACY" });
    const legacyAsset = `${oldPath}/segments/${legacySegment.id}`;
    const { data: jettings } = await request<Jetting[]>(legacyAsset + "/jettings", 200, { cookie });
    expect(jettings[0]).toMatchObject({ dateTime: date, lengthJetted: "108.40", userId: legacyUserId });
    await request(legacyAsset + "/jettings", 405, { cookie, method: "POST", body: {} });
    await request(oldPath, 404, { cookie: otherCookie });
    await request(`${otherBase}/${original.items[0]!.id}`, 404, { cookie: otherCookie });

    const { data: project } = await request<Project>(base, 201, { cookie, method: "POST", body: { name: "North trunk", number: "P-100" } });
    const projectPath = `${base}/${project.id}`;
    await request(projectPath, 200, { cookie, method: "PATCH", body: { name: "North trunk renewal" } });
    const { data: projectPage } = await request<ProjectPage>(base, 200, { cookie });
    expect(projectPage.items[0]?.name).toBe("North trunk renewal");
    const bulk = Array.from({ length: 19 }, (_, i) => ({ OrganizationId: orgId, Name: `Extra ${i}`, Number: `E-${i}` }));
    await db.collection<Row>("Projects").insertMany(await Promise.all(bulk.map(async row => ({ _id: await nextId(db, "Projects"), ...row }))));
    const { data: firstPage } = await request<ProjectPage>(base, 200, { cookie });
    expect(firstPage.items).toHaveLength(20);
    expect(firstPage.hasMore).toBe(true);
    const { data: secondPage } = await request<ProjectPage>(base + "?page=2", 200, { cookie });
    expect(secondPage.items.map(({ id }) => id)).toEqual([original.items[0]!.id]);

    const { data: segment } = await request<Segment>(projectPath + "/segments", 201, { cookie, method: "POST", body: {
      number: "S-100", notes: "New segment", inspectionStatusType: 0,
      coordinates: [[-87.61, 41.90], [-87.64, 41.92]],
    } });
    expect(segment.coordinates).toEqual([[-87.61, 41.90], [-87.64, 41.92]]);
    const segmentPath = `${projectPath}/segments/${segment.id}`;
    const coordinates = [[-87.61, 41.90], [-87.62, 41.91], [-87.64, 41.92]];
    await request(segmentPath, 400, { cookie, method: "PATCH", body: { coordinates: [[181, 0]] } });
    await request(segmentPath, 200, { cookie, method: "PATCH", body: { coordinates } });
    const { data: savedSegment } = await request<Segment>(segmentPath, 200, { cookie });
    expect(savedSegment.coordinates).toEqual(coordinates);
    expect((await db.collection<Row>("Segments").findOne({ _id: segment.id }))?.Coordinates).toEqual(coordinates);
    await request(segmentPath, 200, { cookie, method: "PATCH", body: { coordinates: [] } });
    const { data: emptySegment } = await request<Segment>(segmentPath, 200, { cookie });
    expect(emptySegment.coordinates).toEqual([]);
    await request(segmentPath, 200, { cookie, method: "PATCH", body: { inspectionStatusType: 1 } });
    await request(`${oldPath}/segments/${segment.id}`, 404, { cookie, method: "DELETE" });
    const { data: invalid } = await request<{ fields: object }>(segmentPath + "/records", 400, { cookie, method: "POST", body: {
      dateTime: date, notes: "", directionType: 2, inspectedLength: "123.456", userId: fresh.data.id,
    } });
    expect(invalid.fields).toMatchObject({ inspectedLength: expect.any(String), directionType: expect.any(String), userId: expect.any(String) });
    const { data: inspection } = await request<SegmentRecord>(segmentPath + "/records", 201, { cookie, method: "POST", body: {
      dateTime: date, notes: "Surveyed", directionType: 1, inspectedLength: "99999999.99",
    } });
    expect(inspection).toMatchObject({ dateTime: date, inspectedLength: "99999999.99", userId: legacyUserId });
    const recordPath = `${segmentPath}/records/${inspection.id}`;
    const { data: decimal } = await request<SegmentRecord>(recordPath, 200, { cookie, method: "PATCH", body: { inspectedLength: "12.3" } });
    expect(decimal.inspectedLength).toBe("12.30");
    await request(`${legacyAsset}/records/${inspection.id}`, 404, { cookie, method: "PATCH", body: { notes: "Wrong parent" } });
    await db.collection("UserOrganizations").insertOne({ UserId: fresh.data.id, OrganizationId: orgId });
    const { data: updated } = await request<SegmentRecord>(recordPath, 200, { cookie: otherCookie, method: "PATCH", body: { notes: "Reviewed" } });
    expect(updated).toMatchObject({ notes: "Reviewed", userId: legacyUserId });
    await db.collection("UserOrganizations").deleteOne({ UserId: fresh.data.id, OrganizationId: orgId });
    await request(recordPath, 404, { cookie: otherCookie });

    const manholeBody = { manholeId: "MH-100", inspectionStatusType: 2, inspectedDate: date };
    const { data: manhole } = await request<Manhole>(projectPath + "/manholes", 201, { cookie, method: "POST", body: manholeBody });
    expect(manhole.inspectedDate).toBe(date);
    await request(projectPath + "/manholes", 409, { cookie, method: "POST", body: manholeBody });
    const manholePath = `${projectPath}/manholes/${manhole.id}`;
    await request(manholePath, 200, { cookie, method: "PATCH", body: { inspectionStatusType: 1 } });
    const { data: mr } = await request<ManholeRecord>(manholePath + "/records", 201, { cookie, method: "POST", body: {
      dateTime: date, notes: "Manhole inspected", inspectionStatusType: 1,
    } });
    expect(mr).toMatchObject({ inspectionStatusType: 1, userId: legacyUserId });
    const manholeRecordPath = `${manholePath}/records/${mr.id}`;
    await request(manholeRecordPath, 200, { cookie, method: "GET" });
    await request(manholeRecordPath, 204, { cookie, method: "DELETE" });
    await request(manholeRecordPath, 404, { cookie });

    await request(projectPath, 204, { cookie, method: "DELETE" });
    expect(await db.collection<Row>("Manholes").findOne({ _id: manhole.id })).toBeNull();
    expect(await db.collection<Row>("SegmentRecords").findOne({ _id: inspection.id })).toBeNull();
    expect(await db.collection<Row>("Segments").findOne({ _id: segment.id })).toBeNull();

    const token = cookie.split("=")[1]!;
    const tokenHash = new Bun.CryptoHasher("sha256").update(token).digest("hex");
    await db.collection<Row>("BunSessions").updateOne({ _id: tokenHash }, { $set: { ExpiresAt: new Date(Date.now() + 5000) } });
    await request("/auth/session", 200, { cookie });
    const active = (await db.collection<Row>("BunSessions").findOne({ _id: tokenHash }))!;
    expect((active.ExpiresAt.getTime() - Date.now()) / 1000).toBeGreaterThan(890);
    await db.collection<Row>("BunSessions").updateOne({ _id: tokenHash }, { $set: { ExpiresAt: new Date(Date.now() - 1000) } });
    await request("/auth/session", 401, { cookie });
    await request("/auth/logout", 204, { cookie: otherCookie, method: "POST" });
    await request("/auth/session", 401, { cookie: otherCookie });
  }, 30_000);
});
