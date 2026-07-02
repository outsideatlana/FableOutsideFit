// Two-level cache for external API responses: in-memory (per server instance)
// plus the Supabase api_cache table (shared, survives restarts). The table is
// written with the service-role client; if that key isn't configured we fall
// back to memory-only and keep working.

import { createHash } from "crypto";
import { supabaseService } from "@/lib/supabase/server";

const memory = new Map<string, { value: unknown; expiresAt: number }>();
const MEMORY_MAX = 500;

export function cacheKey(service: string, endpoint: string, params: Record<string, unknown>) {
  const stable = JSON.stringify(params, Object.keys(params).sort());
  const hash = createHash("sha256").update(stable).digest("hex").slice(0, 24);
  return `${service}:${endpoint}:${hash}`;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const hit = memory.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;
  if (hit) memory.delete(key);

  const svc = supabaseService();
  if (!svc) return null;
  try {
    const { data } = await svc
      .from("api_cache")
      .select("response_data, expires_at")
      .eq("cache_key", key)
      .maybeSingle();
    if (!data) return null;
    if (new Date(data.expires_at).getTime() < Date.now()) {
      void svc.from("api_cache").delete().eq("cache_key", key);
      return null;
    }
    memorySet(key, data.response_data, new Date(data.expires_at).getTime());
    return data.response_data as T;
  } catch {
    return null;
  }
}

export async function cacheSet(
  key: string,
  service: string,
  endpoint: string,
  params: Record<string, unknown>,
  value: unknown,
  ttlSeconds: number
) {
  const expiresAt = Date.now() + ttlSeconds * 1000;
  memorySet(key, value, expiresAt);

  const svc = supabaseService();
  if (!svc) return;
  try {
    await svc.from("api_cache").upsert(
      {
        cache_key: key,
        service_name: service,
        endpoint,
        request_params: params,
        response_data: value,
        expires_at: new Date(expiresAt).toISOString(),
      },
      { onConflict: "cache_key" }
    );
  } catch {
    // cache write failures are non-fatal
  }
}

function memorySet(key: string, value: unknown, expiresAt: number) {
  if (memory.size >= MEMORY_MAX) {
    const first = memory.keys().next().value;
    if (first) memory.delete(first);
  }
  memory.set(key, { value, expiresAt });
}

/** Wrap a fetcher with caching. */
export async function cached<T>(
  service: string,
  endpoint: string,
  params: Record<string, unknown>,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const key = cacheKey(service, endpoint, params);
  const hit = await cacheGet<T>(key);
  if (hit !== null) return hit;
  const value = await fetcher();
  await cacheSet(key, service, endpoint, params, value, ttlSeconds);
  return value;
}

export const TTL = {
  taxonomy: 60 * 60 * 24 * 7, // body parts, equipment, muscles, types
  exerciseDetail: 60 * 60 * 24 * 3,
  exerciseSearch: 60 * 60 * 6,
  foodSearch: 60 * 60 * 12,
  nutritionParse: 60 * 60 * 24,
  recipe: 60 * 60 * 24 * 7,
  calculator: 60 * 60 * 24,
  muscleImage: 60 * 60 * 24 * 14,
  aiPlan: 0, // never cached — each generation is unique
} as const;
