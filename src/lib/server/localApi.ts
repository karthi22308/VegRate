import { cookies } from "next/headers";

const API_BASE_URL = (
  process.env.API_SERVER_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://app-ifresh-api-dvggg3c9ezahcmhq.southindia-01.azurewebsites.net/api/v1"
).replace(/\/$/, "");

export class LocalApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "LocalApiError";
  }
}

export async function fetchLocalApi<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const session = (await cookies()).get("ifresh_session")?.value;
  if (session) headers.set("Cookie", `ifresh_session=${session}`);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null;
    throw new LocalApiError(
      body?.detail || `Backend request ${path} failed with HTTP ${response.status}`,
      response.status
    );
  }
  return (await response.json()) as T;
}

export async function proxyLocalApi(request: Request, path: string): Promise<Response> {
  const headers = new Headers({
    Accept: "application/json",
    "Cache-Control": "no-store",
  });
  const contentType = request.headers.get("content-type");
  const cookie = request.headers.get("cookie");
  if (contentType) headers.set("Content-Type", contentType);
  if (cookie) headers.set("Cookie", cookie);
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: "no-store",
  });
  const responseHeaders = new Headers({
    "Cache-Control": "no-store",
  });
  const responseContentType = response.headers.get("content-type");
  const setCookie = response.headers.get("set-cookie");
  if (responseContentType) responseHeaders.set("Content-Type", responseContentType);
  if (setCookie) responseHeaders.set("Set-Cookie", setCookie);
  return new Response(await response.arrayBuffer(), {
    status: response.status,
    headers: responseHeaders,
  });
}
