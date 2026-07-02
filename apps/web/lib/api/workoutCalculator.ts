// Workout and Fitness Calculator API — body composition & training metrics.
// Falls back to local formulas (lib/calc.ts) when the key/API is unavailable;
// callers decide the fallback, this module only wraps the API.

import { rapidFetch, hasRapidKey } from "./rapid";
import { cached, TTL } from "./cache";
import * as calc from "@/lib/calc";
import type { FitnessProfile } from "@/lib/types";

const HOST = "workout-and-fitness-calculator.p.rapidapi.com";
const SERVICE = "workout_calculator";

export interface ProfileInput {
  weight_kg: number;
  height_cm: number;
  age: number;
  gender: string;
  activity_level: string;
  goal: string; // lose | maintain | gain (API vocabulary)
  body_fat_pct?: number;
  waist_cm?: number;
  neck_cm?: number;
  hip_cm?: number;
}

/**
 * Full fitness profile. Uses the API /profile endpoint when a key is present;
 * otherwise computes everything locally so the page always works.
 */
export async function fitnessProfile(input: ProfileInput): Promise<FitnessProfile> {
  if (hasRapidKey(SERVICE)) {
    try {
      const raw = await cached(SERVICE, "profile", { ...input }, TTL.calculator, () =>
        rapidFetch<Record<string, unknown>>({
          service: SERVICE,
          host: HOST,
          path: "/profile",
          query: input as unknown as Record<string, string | number | undefined>,
        })
      );
      const fromApi = normalizeProfile(raw);
      if (fromApi) return fromApi;
      // fall through to local calculation on unrecognized shape
    } catch {
      // fall back to local formulas below
    }
  }
  return localProfile(input);
}

function normalizeProfile(raw: Record<string, unknown>): FitnessProfile | null {
  const d = ((raw.data ?? raw.result ?? raw) ?? {}) as Record<string, unknown>;
  const bmiVal = pickNum(d, ["bmi", "BMI"]);
  const bmrVal = pickNum(d, ["bmr", "BMR"]);
  if (bmiVal === undefined && bmrVal === undefined) return null;

  const macros = (d.macros ?? d.macro_split ?? {}) as Record<string, unknown>;
  return {
    bmi: bmiVal,
    bmiCategory: strOrUndef(d.bmi_category ?? d.bmiCategory),
    bmr: bmrVal,
    tdee: pickNum(d, ["tdee", "TDEE"]),
    targetCalories: pickNum(d, ["target_calories", "goal_calories", "calories"]),
    macros: macros && Object.keys(macros).length
      ? {
          protein_g: pickNum(macros, ["protein", "protein_g"]) ?? 0,
          carbs_g: pickNum(macros, ["carbs", "carbs_g", "carbohydrates"]) ?? 0,
          fat_g: pickNum(macros, ["fat", "fat_g"]) ?? 0,
        }
      : undefined,
    bodyFatPct: pickNum(d, ["body_fat_pct", "body_fat", "bodyFat"]),
    leanBodyMassKg: pickNum(d, ["lean_body_mass", "lbm"]),
    ffmi: pickNum(d, ["ffmi", "FFMI"]),
    waterTargetMl: pickNum(d, ["water_intake_ml", "water_ml", "daily_water_intake"]),
    source: "api",
    raw,
  };
}

export function localProfile(input: ProfileInput): FitnessProfile {
  const bmiVal = calc.bmi(input.weight_kg, input.height_cm);
  const mifflin = calc.bmrMifflin(input.weight_kg, input.height_cm, input.age, input.gender);
  const harris = calc.bmrHarris(input.weight_kg, input.height_cm, input.age, input.gender);
  const tdeeVal = calc.tdee(mifflin, input.activity_level);
  const goalMap: Record<string, string> = { lose: "fat_loss", gain: "muscle_gain", maintain: "general_fitness" };
  const target = calc.targetCalories(tdeeVal, goalMap[input.goal] ?? input.goal);

  const lbm = input.body_fat_pct
    ? input.weight_kg * (1 - input.body_fat_pct / 100)
    : undefined;
  const ffmi = lbm ? lbm / Math.pow(input.height_cm / 100, 2) : undefined;

  return {
    bmi: round1(bmiVal),
    bmiCategory: calc.bmiCategory(bmiVal),
    bmr: Math.round(mifflin),
    bmrFormulas: { mifflin_st_jeor: Math.round(mifflin), harris_benedict: Math.round(harris) },
    tdee: Math.round(tdeeVal),
    tdeeByActivity: Object.fromEntries(
      Object.keys(calc.ACTIVITY_FACTORS).map((k) => [k, Math.round(calc.tdee(mifflin, k))])
    ),
    targetCalories: Math.round(target),
    macros: calc.macroSplit(target, input.weight_kg, goalMap[input.goal] ?? input.goal),
    bodyFatPct: input.body_fat_pct,
    leanBodyMassKg: lbm ? round1(lbm) : undefined,
    ffmi: ffmi ? round1(ffmi) : undefined,
    waterTargetMl: calc.waterTargetMl(input.weight_kg),
    source: "local",
  };
}

/** One-rep max — API when available, local formulas otherwise. */
export async function oneRepMax(weight: number, reps: number) {
  if (hasRapidKey(SERVICE)) {
    try {
      const raw = await cached(SERVICE, "one-rep-max", { weight, reps }, TTL.calculator, () =>
        rapidFetch<Record<string, unknown>>({
          service: SERVICE,
          host: HOST,
          path: "/one-rep-max",
          query: { weight, reps },
        })
      );
      const d = ((raw.data ?? raw.result ?? raw) ?? {}) as Record<string, unknown>;
      const avg = pickNum(d, ["one_rep_max", "average", "orm", "1rm"]);
      if (avg !== undefined) {
        return { source: "api" as const, average: avg, formulas: d, raw };
      }
    } catch { /* fall through */ }
  }
  const local = calc.oneRepMax(weight, reps);
  return {
    source: "local" as const,
    average: round1(local.average),
    formulas: {
      epley: round1(local.epley),
      brzycki: round1(local.brzycki),
      lombardi: round1(local.lombardi),
    },
  };
}

function pickNum(obj: Record<string, unknown>, keys: string[]): number | undefined {
  for (const k of keys) {
    const n = Number(obj[k]);
    if (Number.isFinite(n) && obj[k] !== null && obj[k] !== undefined && obj[k] !== "") return n;
  }
  return undefined;
}
function strOrUndef(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}
function round1(n: number) {
  return Math.round(n * 10) / 10;
}
