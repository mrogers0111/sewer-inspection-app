import { connectDatabase, initializeDatabase } from "../src/server/database";

const [mode, ...extra] = Bun.argv.slice(2);
if (extra.length || (mode !== "init" && mode !== "migrate")) {
  throw new Error("Use bun run db/setup.ts init or bun run db/setup.ts migrate.");
}

const { client, db } = await connectDatabase();
try {
  await initializeDatabase(db);
  console.log(`MongoDB indexes ready in ${db.databaseName}.`);
} finally {
  await client.close();
}
