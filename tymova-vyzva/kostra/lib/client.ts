export class ApiError extends Error {
  /** `code` names the few refusals a screen answers by itself, such as "team_code". */
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

export const UNREACHABLE = "Nepodařilo se připojit. Zkontroluj internet.";
export const GUEST_ONLY = "Jako host si to jen zkoušíš, nic se neuložilo.";
const TIMEOUT_MS = 30_000;

// Every request passes through api(), so this is the one place that keeps a guest's taps on the device.
let guest = false;
export const setGuestMode = (on: boolean) => { guest = on; };
export const guestMode = () => guest;
const guestReads: Record<string, string> = { "/api/state": "/api/guest/state", "/api/feed": "/api/guest/feed" };

/** GET without a body, POST with one. A refusal arrives as an ApiError with the server's sentence. */
export async function api<T = { ok: true }>(url: string, body?: unknown): Promise<T> {
  if (guest) {
    const [path, query] = url.split(/(?=\?)/);
    if (body === undefined) url = (guestReads[path] ?? path) + (query ?? "");
    else if (url === "/api/logout") url = "/api/guest/logout";
    else if (url !== "/api/guest/logout" && url !== "/api/tym") throw new ApiError(403, GUEST_ONLY);
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(response.status, data?.error || "Něco se nepovedlo. Zkus to znovu.", data?.code);
    if (!data || typeof data !== "object") throw new ApiError(502, "Odpověď je neúplná. Zkus to znovu.");
    return data as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, controller.signal.aborted ? "Server dlouho neodpovídá. Zkus to znovu." : UNREACHABLE);
  } finally {
    clearTimeout(timeout);
  }
}

export const message = (e: unknown) => e instanceof Error ? e.message : "Něco se nepovedlo. Zkus to znovu.";

/** localStorage that never throws: private windows and full phones only lose the memory between visits. */
export const memory = {
  get(key: string) { try { return localStorage.getItem("vyzva:" + key); } catch { return null; } },
  set(key: string, value: string) { try { localStorage.setItem("vyzva:" + key, value); } catch { /* This visit only. */ } },
};
