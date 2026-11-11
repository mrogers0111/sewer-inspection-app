import { serve } from "bun";
import index from "./index.html";
import { createApi } from "./server/api";
import { connectDatabase, initializeDatabase } from "./server/database";

const production = Bun.env.NODE_ENV === "production";
const publicOrigin = Bun.env.PUBLIC_ORIGIN ? new URL(Bun.env.PUBLIC_ORIGIN).origin : undefined;
const { client, db } = await connectDatabase();
await initializeDatabase(db);
const api = createApi(db, { secure: production, origin: publicOrigin });

const server = serve({
  port: Number(Bun.env.PORT ?? 3000),
  hostname: Bun.env.HOST ?? "127.0.0.1",
  maxRequestBodySize: 512 * 1024,
  routes: { "/api": api, "/api/*": api, "/*": index },
  development: !production && { hmr: true },
});

console.log(`Sewer Inspection is running at ${server.url}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await server.stop(true);
    await client.close();
  });
}
