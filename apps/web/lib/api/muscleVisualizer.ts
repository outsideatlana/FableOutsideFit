// Muscle Visualizer API by AscendAPI — returns binary images. We proxy the
// bytes through our API routes (key stays server-side) and cache them base64
// in api_cache keyed by the parameter hash.

import { rapidFetchRaw } from "./rapid";
import { cached, TTL } from "./cache";

const HOST = "muscle-visualizer-api.p.rapidapi.com";
const SERVICE = "muscle-visualizer";

export interface VisualizeCommon {
  gender: "male" | "female";
  background: string; // "transparent" | "white" | hex
  size: "small" | "medium" | "large" | "xlarge";
  format: "jpeg" | "png" | "webp";
}

interface CachedImage {
  contentType: string;
  base64: string;
}

async function fetchImage(path: string, query: Record<string, string>): Promise<CachedImage> {
  return cached(SERVICE, path, query, TTL.muscleImage, async () => {
    const res = await rapidFetchRaw({
      service: SERVICE,
      host: HOST,
      path,
      query,
      timeoutMs: 20000,
    });
    const buf = Buffer.from(await res.arrayBuffer());
    return {
      contentType: res.headers.get("content-type") ?? `image/${query.format ?? "png"}`,
      base64: buf.toString("base64"),
    };
  });
}

export function workoutVisualization(opts: VisualizeCommon & {
  targetMuscles: string[];
  targetMusclesColor: string;
  secondaryMuscles: string[];
  secondaryMusclesColor: string;
}) {
  return fetchImage("/api/v1/visualize/workout", {
    targetMuscles: opts.targetMuscles.join(","),
    targetMusclesColor: opts.targetMusclesColor,
    // API requires the params even when the secondary list is empty
    secondaryMuscles: opts.secondaryMuscles.length ? opts.secondaryMuscles.join(",") : opts.targetMuscles.join(","),
    secondaryMusclesColor: opts.secondaryMusclesColor,
    gender: opts.gender,
    background: opts.background,
    size: opts.size,
    format: opts.format,
  });
}

export function highlightVisualization(opts: VisualizeCommon & {
  muscles: string[];
  color: string;
}) {
  return fetchImage("/api/v1/visualize", {
    muscles: opts.muscles.join(","),
    color: opts.color,
    gender: opts.gender,
    background: opts.background,
    size: opts.size,
    format: opts.format,
  });
}

export function heatmapVisualization(opts: VisualizeCommon & {
  muscles: string[];
  colors: string[]; // one per muscle
}) {
  return fetchImage("/api/v1/visualize/heatmap", {
    muscles: opts.muscles.join(","),
    colors: opts.colors.join(","),
    gender: opts.gender,
    background: opts.background,
    size: opts.size,
    format: opts.format,
  });
}

export async function getVisualizerMuscles(): Promise<string[]> {
  return cached(SERVICE, "muscles", {}, TTL.taxonomy, async () => {
    const res = await rapidFetchRaw({ service: SERVICE, host: HOST, path: "/api/v1/muscles" });
    const json = await res.json();
    // Response may be a bare array or an envelope
    return Array.isArray(json) ? json : (json.data ?? []);
  });
}

/**
 * Map ExerciseDB muscle names to Muscle Visualizer enum names (upper snake).
 * Unknown names are upper-cased best-effort; the visualizer ignores unknowns.
 */
export function toVisualizerMuscles(names: string[]): string[] {
  const map: Record<string, string> = {
    "lats": "BACK", "upper back": "BACK", "lower back": "LOWERBACK", "traps": "TRAPS",
    "abductors": "ABDUCTORS", "adductors": "ADDUCTORS", "abs": "ABS", "core": "ABS",
    "biceps": "BICEPS", "triceps": "TRICEPS", "forearms": "FOREARMS",
    "calves": "CALVES", "quads": "QUADS", "quadriceps": "QUADS",
    "hamstrings": "HAMSTRINGS", "glutes": "GLUTES", "chest": "CHEST",
    "pectorals": "CHEST", "shoulders": "SHOULDERS", "delts": "SHOULDERS",
    "deltoids": "SHOULDERS", "neck": "NECK", "obliques": "OBLIQUES",
    "cardiovascular system": "HEART",
  };
  const out = new Set<string>();
  for (const n of names) {
    const key = n.trim().toLowerCase();
    out.add(map[key] ?? key.toUpperCase().replace(/[^A-Z]/g, ""));
  }
  return [...out].filter(Boolean);
}
