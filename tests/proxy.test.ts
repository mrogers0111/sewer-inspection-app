import { expect, test } from "bun:test";
import { createApiProxy } from "../src/lib/proxy";

test("development proxy forwards API payloads, cookies, and response cookies to .NET", async () => {
  let received: { path: string; origin: string | null; cookie: string | null; body: unknown } | undefined;
  const upstream = Bun.serve({ hostname: "127.0.0.1", port: 0, async fetch(request) {
    received = { path: new URL(request.url).pathname + new URL(request.url).search, origin: request.headers.get("Origin"), cookie: request.headers.get("Cookie"), body: await request.json() };
    return Response.json({ id: "507f1f77bcf86cd799439011" }, { status: 201, headers: { "Set-Cookie": "session=test; HttpOnly; Path=/" } });
  } });
  try {
    const proxy = createApiProxy(upstream.url.origin);
    const response = await proxy(new Request("http://frontend.local/api/auth/login?test=1", {
      method: "POST", headers: { Origin: "http://frontend.local", "Content-Type": "application/json", Cookie: "previous=token" }, body: JSON.stringify({ email: "user@example.test", password: "password" }),
    }));
    expect(response.status).toBe(201);
    expect(response.headers.get("Set-Cookie")).toContain("session=test");
    expect(received).toEqual({ path: "/api/auth/login?test=1", origin: upstream.url.origin, cookie: "previous=token", body: { email: "user@example.test", password: "password" } });
  } finally { await upstream.stop(true); }
});

test("development proxy rejects cross-origin writes before contacting the backend", async () => {
  const response = await createApiProxy("http://127.0.0.1:1")(new Request("http://frontend.local/api/auth/register", {
    method: "POST", headers: { Origin: "https://other.example" }, body: "{}",
  }));
  expect(response.status).toBe(403);
});
