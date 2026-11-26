export function createApiProxy(backendUrl: string) {
  const backend = new URL(backendUrl);
  if (!["http:", "https:"].includes(backend.protocol)) throw new Error("BACKEND_URL must be an HTTP or HTTPS origin.");
  return async (request: Request) => {
    const url = new URL(request.url);
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && request.headers.get("Origin") !== url.origin) {
      return Response.json({ message: "Request origin is not allowed." }, { status: 403 });
    }
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.delete("content-length");
    headers.delete("connection");
    if (headers.has("Origin")) headers.set("Origin", backend.origin);
    try {
      return await fetch(new URL(url.pathname + url.search, backend), {
        method: request.method, headers, body: request.body, redirect: "manual", signal: request.signal,
      });
    } catch {
      return Response.json({ message: "Could not reach SewerInspectionApp. Start the .NET API and check BACKEND_URL." }, { status: 502 });
    }
  };
}
