import path from "node:path";

const backendRoot = Bun.argv[2];
if (!backendRoot) throw new Error("Usage: bun tests/integration/verify-dotnet.ts /path/to/SewerInspectionApp");
const contentRoot = path.resolve(backendRoot, "SewerInspectionApp");
const config = await Bun.file(path.join(contentRoot, "appsettings.json")).json();
const uri = Bun.env.MongoDB__ConnectionString ?? config.MongoDB?.ConnectionString;
if (!uri) throw new Error("Configure MongoDB:ConnectionString in the .NET app or MongoDB__ConnectionString.");
const database = "test_sewer_integration_" + crypto.randomUUID().replaceAll("-", "");
const configuration = Bun.env.SEWER_SMOKE_CONFIGURATION ?? "Debug";
function freePort() {
  const server = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() });
  const port = server.port!;
  server.stop(true);
  return port;
}
const backendUrl = `http://127.0.0.1:${freePort()}`;
const frontendUrl = `http://127.0.0.1:${freePort()}`;
const env = { ...Bun.env, ASPNETCORE_ENVIRONMENT: "Development", MongoDB__ConnectionString: uri, MongoDB__DatabaseName: database, Frontend__DistPath: path.resolve("dist") };
const backend = Bun.spawn(["dotnet", path.join(contentRoot, `bin/${configuration}/net10.0/SewerInspectionApp.dll`), "--urls", backendUrl, "--contentRoot", contentRoot], { env, stdout: "ignore", stderr: "inherit" });
const frontend = Bun.spawn(["bun", "src/index.ts"], { env: { ...Bun.env, HOST: "127.0.0.1", PORT: new URL(frontendUrl).port, BACKEND_URL: backendUrl }, stdout: "ignore", stderr: "inherit" });
try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const response = await fetch(frontendUrl + "/api/auth/session");
      if (response.status === 401) { ready = true; break; }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error("Frontend/.NET startup did not become ready.");
  const direct = await fetch(backendUrl);
  if (direct.status !== 200) throw new Error(".NET did not serve the built frontend.");
  const openapi = await fetch(backendUrl + "/openapi/v1.json");
  if (openapi.status !== 200) throw new Error("OpenAPI could not be generated.");
  const csrf = await fetch(frontendUrl + "/api/auth/register", { method: "POST", headers: { Origin: "https://example.invalid", "Content-Type": "application/json" }, body: "{}" });
  if (csrf.status !== 403) throw new Error("Cross-origin mutations were not blocked.");
  const tests = Bun.spawn(["dotnet", "test", path.join(backendRoot, "SewerInspectionApp.slnx"), "--configuration", configuration, "--no-build", "--filter", "FullyQualifiedName~FrontendIntegrationTests"], {
    env: { ...env, SEWER_SMOKE_URL: frontendUrl, SEWER_SMOKE_MONGO_URI: uri, SEWER_SMOKE_DATABASE: database }, stdout: "inherit", stderr: "inherit",
  });
  process.exitCode = await tests.exited;
} finally {
  frontend.kill(); backend.kill();
  await Promise.all([frontend.exited, backend.exited]);
}
