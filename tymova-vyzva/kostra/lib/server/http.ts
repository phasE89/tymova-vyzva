/** What the page has to do about a refusal: ask for the team's code, or ask the coach whether he means it. */
export type Code = "team_code" | "confirm" | "other_player";
/** A refusal with a sentence for the child (or the coach) and its status. Anything else thrown is our fault: 503. */
export class ApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly code?: Code) { super(message); }
}
export function check(value: unknown, message: string, status = 400, code?: Code): asserts value {
  if (!value) throw new ApiError(status, message, code);
}

export type Form = Record<string, unknown>;
export function integer(value: unknown, min: number, max: number, label: string) {
  check(typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max,
    `Zkontroluj pole „${label}“. Patří sem celé číslo od ${min} do ${max}.`);
  return value;
}
export function uuid(value: unknown) {
  check(typeof value === "string" && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value), "Záznam má neplatné označení.");
  return value.toLowerCase();
}
export function text(value: unknown, max: number, label: string) {
  check(typeof value === "string" && value.trim().length > 0 && value.trim().length <= max, `Zkontroluj pole „${label}“.`);
  return value.trim();
}
export function date(value: unknown) {
  const at = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T12:00:00Z") : null;
  check(at && Number.isFinite(+at) && at.toISOString().slice(0, 10) === value, "Zadej platné datum.");
  return value as string;
}

/** The body of a change: JSON up to 16 KB sent by our own page. */
export async function readForm(request: Request): Promise<Form> {
  const foreign = "Požadavek přišel z jiné stránky.";
  check(request.headers.get("sec-fetch-site") !== "cross-site", foreign, 403);
  const origin = request.headers.get("origin");
  // The host header, not request.url: Next may build the latter from the address it listens on.
  check(!origin || new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host), foreign, 403);
  check(request.headers.get("content-type")?.split(";")[0].trim() === "application/json", "Použij JSON.", 415);
  check(Number(request.headers.get("content-length") ?? 0) <= 16384, "Požadavek je příliš velký.", 413);
  const body = await request.text();
  check(body.length <= 16384, "Požadavek je příliš velký.", 413);
  let form: unknown;
  try { form = JSON.parse(body); } catch { form = null; }
  check(form && typeof form === "object" && !Array.isArray(form), "Neplatný obsah požadavku.");
  return form as Form;
}
