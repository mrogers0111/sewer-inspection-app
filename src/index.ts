import { serve } from "bun";
import index from "./index.html";
import { createApiProxy } from "./lib/proxy";

const production = Bun.env.NODE_ENV === "production";
const api = createApiProxy(Bun.env.BACKEND_URL ?? "http://localhost:5179");

const server = serve({
  port: Number(Bun.env.PORT ?? 3000),
  hostname: Bun.env.HOST ?? "127.0.0.1",
  routes: { "/api": api, "/api/*": api, "/*": index },
  development: !production && { hmr: true },
});

console.log(`Sewer Inspection is running at ${server.url}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await server.stop(true);
  });
}
