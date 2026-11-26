export class ApiError extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string> = {}) {
    super(message);
  }
}

export async function api<T>(path: string, options: {
  method?: "GET" | "POST" | "PATCH" | "DELETE"; data?: Record<string, unknown>;
  signal?: AbortSignal; authForm?: boolean;
} = {}): Promise<T> {
  const { method = "GET", data, signal, authForm = false } = options;
  let response: Response;
  try {
    response = await fetch("/api" + path, {
      method, signal,
      headers: data ? { "Content-Type": "application/json" } : undefined,
      body: data ? JSON.stringify(data) : undefined,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, "Could not reach the server. Check your connection and try again.");
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => ({}));
  if (response.ok) return body as T;
  if (response.status === 401 && !authForm && path !== "/auth/session" && !signal?.aborted) {
    window.dispatchEvent(new Event("session-expired"));
  }
  const fields = body.fields ?? (body.errors ? Object.fromEntries(Object.entries(body.errors).map(([key, value]) =>
    [key.charAt(0).toLowerCase() + key.slice(1), Array.isArray(value) ? value.join(" ") : String(value)])) : undefined);
  throw new ApiError(response.status, body.message ?? body.detail ?? body.title ?? "The request could not be completed.", fields);
}
