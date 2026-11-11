import { MongoClient, type Db, type Document } from "mongodb";

export type Row = Document & { _id: number | string };
export const collation = { locale: "en", strength: 1 } as const;

export function databaseName(uri = Bun.env.MONGODB_URI, name = Bun.env.MONGODB_DATABASE) {
  const uriDatabase = uri?.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/)?.[1];
  return name || (uriDatabase ? decodeURIComponent(uriDatabase) : "sewer_inspection_app");
}

export async function connectDatabase(uri = Bun.env.MONGODB_URI, name = Bun.env.MONGODB_DATABASE) {
  if (!uri || !/^mongodb(?:\+srv)?:\/\//.test(uri)) {
    throw new Error("Set MONGODB_URI to a MongoDB connection URI. See README.md.");
  }
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const db = client.db(databaseName(uri, name));
    await db.command({ ping: 1 });
    return { client, db };
  } catch (error) {
    await client.close();
    throw error;
  }
}

export async function initializeDatabase(db: Db) {
  await db.collection("Users").createIndex({ Email: 1 }, { unique: true, collation });
  await db.collection("Organizations").createIndex({ Name: 1 }, { unique: true, collation });
  await db.collection("UserOrganizations").createIndex({ UserId: 1, OrganizationId: 1 }, { unique: true });
  await db.collection("Projects").createIndex({ OrganizationId: 1, _id: -1 });
  await db.collection("Segments").createIndex({ ProjectId: 1, _id: 1 });
  await db.collection("Manholes").createIndex({ ProjectId: 1, ManholeId: 1 }, { unique: true, collation });
  for (const [name, parent] of [["SegmentRecords", "SegmentId"], ["Jettings", "SegmentId"], ["ManholeRecords", "ManholeId"]] as const) {
    await db.collection(name).createIndex({ [parent]: 1, DateTime: -1, _id: -1 });
  }
  await db.collection("BunSessions").createIndex({ ExpiresAt: 1 }, { expireAfterSeconds: 0 });
}

export async function nextId(db: Db, collection: string) {
  const counter = await db.collection<{ _id: string; value: number }>("Counters").findOneAndUpdate(
    { _id: collection }, { $inc: { value: 1 } }, { upsert: true, returnDocument: "after" },
  );
  if (!counter || counter.value > 2147483647) throw new Error("Numeric identifiers exhausted.");
  return counter.value;
}
