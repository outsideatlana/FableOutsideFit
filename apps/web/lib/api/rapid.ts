// Shared server-side RapidAPI helper. This module must NEVER be imported from
// client components — keys live only in server env vars.

export class RapidApiError extends Error {
  constructor(
    message: string,
    public readonly service: string,
    public readonly status?: number,
    public readonly friendly = true
  ) {
    super(message);
  }
}

const KEY_OVERRIDES: Record<string, string | undefined> = {
  exercisedb: process.env.RAPIDAPI_EXERCISEDB_ASCEND_KEY,
  "muscle-visualizer": process.env.RAPIDAPI_MUSCLE_VISUALIZER_KEY,
  fitengine: process.env.RAPIDAPI_FITENGINE_KEY,
  myfitnesspal2: process.env.RAPIDAPI_MYFITNESSPAL_KEY,
  api_ninjas: process.env.RAPIDAPI_API_NINJAS_NUTRITION_KEY,
  fatsecret4: process.env.RAPIDAPI_FATSECRET_KEY,
  workout_calculator: process.env.RAPIDAPI_WORKOUT_CALCULATOR_KEY,
  nutrition_calculator: process.env.RAPIDAPI_NUTRITION_CALCULATOR_KEY,
  exercisedb_legacy: process.env.RAPIDAPI_EXERCISEDB_LEGACY_KEY,
};

export function rapidKey(service: string): string | null {
  const key = KEY_OVERRIDES[service] || process.env.RAPIDAPI_KEY;
  if (!key || key.startsWith("your_")) return null;
  return key;
}

export function hasRapidKey(service: string) {
  return rapidKey(service) !== null;
}

interface RapidFetchOptions {
  service: string;
  host: string;
  path: string; // starts with /
  query?: Record<string, string | number | undefined>;
  method?: "GET" | "POST";
  body?: unknown;
  timeoutMs?: number;
}

/** Fetch JSON from a RapidAPI host. Throws RapidApiError with a friendly flag. */
export async function rapidFetch<T>(opts: RapidFetchOptions): Promise<T> {
  const res = await rapidFetchRaw(opts);
  return (await res.json()) as T;
}

/** Fetch raw response (for binary image proxying). */
export async function rapidFetchRaw(opts: RapidFetchOptions): Promise<Response> {
  const key = rapidKey(opts.service);
  if (!key) {
    throw new RapidApiError(
      "External data is not configured yet — add your RapidAPI key in the server environment (RAPIDAPI_KEY).",
      opts.service
    );
  }

  const url = new URL(`https://${opts.host}${opts.path}`);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        "X-RapidAPI-Key": key,
        "X-RapidAPI-Host": opts.host,
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (e) {
    throw new RapidApiError(
      `Could not reach ${opts.service} — check your connection and try again.`,
      opts.service,
      undefined,
      true
    );
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const status = res.status;
    const msg =
      status === 429
        ? `${opts.service} rate limit reached — try again in a moment.`
        : status === 401 || status === 403
          ? `${opts.service} rejected the API key — verify your RapidAPI subscription.`
          : `${opts.service} returned an error (${status}).`;
    throw new RapidApiError(msg, opts.service, status);
  }
  return res;
}
