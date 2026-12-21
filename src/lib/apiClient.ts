export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://app-ifresh-api-dvggg3c9ezahcmhq.southindia-01.azurewebsites.net/api/v1"
).replace(/\/$/, "");

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null) as
    | T
    | { detail?: unknown; error?: unknown }
    | null;
  if (!response.ok) {
    const rawDetail =
      payload && typeof payload === "object"
        ? "detail" in payload
          ? payload.detail
          : "error" in payload
            ? payload.error
            : null
        : null;
    const detail =
      typeof rawDetail === "string"
        ? rawDetail
        : Array.isArray(rawDetail)
          ? rawDetail
              .map((item) =>
                item && typeof item === "object" && "msg" in item &&
                typeof item.msg === "string"
                  ? item.msg
                  : null
              )
              .filter((message): message is string => message !== null)
              .join("; ")
          : null;
    throw new ApiError(
      detail || `Request failed (${response.status})`,
      response.status
    );
  }
  if (!payload) throw new ApiError("The API returned an empty response", 502);
  return payload as T;
}
