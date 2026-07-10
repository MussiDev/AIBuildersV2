/**
 * Thin API client for the frontend. Attaches the access token, speaks the
 * backend's uniform error envelope, and exposes a typed ApiError so forms can
 * show the readable message and preserve the user's input on failure (FR-034).
 * Access control and filtering are ALWAYS enforced server-side (NFR-003); this
 * client never decides what data the user may see.
 */

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001/api/v1";

const ACCESS_TOKEN_KEY = "fgc.accessToken";
const REFRESH_TOKEN_KEY = "fgc.refreshToken";

export interface ApiErrorBody {
  code: string;
  message: string;
  requestId: string;
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const tokenStore = {
  get access(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  },
  get refresh(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  },
  set(access: string, refresh: string): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(ACCESS_TOKEN_KEY, access);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
  },
  clear(): void {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  { method = "GET", body, auth = true }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth && tokenStore.access) {
    headers["Authorization"] = `Bearer ${tokenStore.access}`;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // Network failure: surface a readable error; callers keep form state (FR-034).
    throw new ApiError(
      "NETWORK_ERROR",
      "No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.",
      0,
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const payload = (await res.json().catch(() => null)) as
    | { error?: ApiErrorBody }
    | T
    | null;

  if (!res.ok) {
    const err = (payload as { error?: ApiErrorBody } | null)?.error;
    throw new ApiError(
      err?.code ?? "UNKNOWN",
      err?.message ?? "Ocurrió un error inesperado.",
      res.status,
      err?.requestId,
    );
  }

  return payload as T;
}
