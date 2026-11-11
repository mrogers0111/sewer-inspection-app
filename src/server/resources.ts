import type { Db } from "mongodb";
import { collation, nextId, type Row } from "./database";
import { HttpError, empty, integerId, json, methodNotAllowed, notFound, readObject, uuidPattern } from "./http";
import { parseFields, projects, type Resource } from "./schema";

type ParentId = number | string;

function project(resource: Resource, row: Row) {
  const result: Record<string, unknown> = { id: row._id, [resource.parentKey]: row[resource.parent] };
  if (resource.authored) result.userId = row.UserId;
  for (const [name, field] of Object.entries(resource.fields)) {
    const value = row[field.column];
    result[name] = field.format === "date" ? String(value).replace(" ", "T")
      : field.format === "text" ? Number(value).toFixed(2) : value;
  }
  return result;
}

async function find(db: Db, resource: Resource, parent: ParentId, id: number) {
  return await db.collection<Row>(resource.table).findOne({ _id: id, [resource.parent]: parent }) ?? notFound();
}

// Remove the parent first so every API path stops exposing its descendants,
// even if cleanup is interrupted. Repeating cleanup is safe.
async function remove(db: Db, resource: Resource, row: Row) {
  await db.collection<Row>(resource.table).deleteOne({ _id: row._id });
  for (const child of resource.children ?? []) {
    const rows = db.collection<Row>(child.table).find({ [child.parent]: row._id });
    for await (const descendant of rows) await remove(db, child, descendant);
  }
}

const pageSize = 20;

async function collection(db: Db, resource: Resource, parent: ParentId, userId: string, request: Request) {
  const records = db.collection<Row>(resource.table);
  if (request.method === "GET") {
    const cursor = records.find({ [resource.parent]: parent });
    if (resource.paginated) {
      const page = integerId(new URL(request.url).searchParams.get("page") ?? "1");
      const items = await cursor.sort({ _id: -1 }).skip((page - 1) * pageSize).limit(pageSize + 1).toArray();
      return json({ items: items.slice(0, pageSize).map(row => project(resource, row)), page, hasMore: items.length > pageSize });
    }
    const rows = await cursor.sort(resource.authored ? { DateTime: -1, _id: -1 } : { _id: 1 }).toArray();
    return json(rows.map(row => project(resource, row)));
  }

  const methods = resource.readOnly ? ["GET"] : ["GET", "POST"];
  if (request.method !== "POST" || resource.readOnly) return methodNotAllowed(methods);
  const values = parseFields(resource.fields, await readObject(request), false);
  const row: Row = { _id: await nextId(db, resource.table), ...values, [resource.parent]: parent };
  if (resource.authored) row.UserId = userId;
  await records.insertOne(row);
  return json(project(resource, row), 201);
}

async function resourceRequest(db: Db, resource: Resource, parent: ParentId, userId: string, request: Request, path: string[]): Promise<Response> {
  if (path[0] !== resource.path) notFound();
  if (path.length === 1) return collection(db, resource, parent, userId, request);
  if (resource.readOnly) notFound();
  const id = integerId(path[1]!);
  const row = await find(db, resource, parent, id);
  if (path.length > 2) {
    const child = resource.children?.find(({ path: name }) => name === path[2]) ?? notFound();
    return resourceRequest(db, child, id, userId, request, path.slice(2));
  }
  switch (request.method) {
    case "GET": return json(project(resource, row));
    case "PATCH": {
      const values = parseFields(resource.fields, await readObject(request), true);
      const updated = await db.collection<Row>(resource.table).findOneAndUpdate(
        { _id: id, [resource.parent]: parent }, { $set: values }, { returnDocument: "after" },
      );
      return json(project(resource, updated ?? notFound()));
    }
    case "DELETE":
      await remove(db, resource, row);
      return empty();
    default: return methodNotAllowed(["GET", "PATCH", "DELETE"]);
  }
}

export async function organizationsRequest(db: Db, userId: string, request: Request, path: string[]) {
  if (!path.length) {
    if (request.method !== "GET") return methodNotAllowed(["GET"]);
    const memberships = await db.collection("UserOrganizations").find({ UserId: userId }).toArray();
    const organizations = await db.collection<Row>("Organizations")
      .find({ _id: { $in: memberships.map(row => row.OrganizationId as string) } })
      .collation(collation).sort({ Name: 1, _id: 1 }).toArray();
    return json(organizations.map(row => ({ id: row._id, name: row.Name })));
  }
  const organizationId = path[0]!.toLowerCase();
  if (!uuidPattern.test(organizationId)) throw new HttpError(400, "Invalid organization ID.");
  const membership = await db.collection("UserOrganizations").findOne({ UserId: userId, OrganizationId: organizationId });
  if (!membership) notFound();
  return resourceRequest(db, projects, organizationId, userId, request, path.slice(1));
}
