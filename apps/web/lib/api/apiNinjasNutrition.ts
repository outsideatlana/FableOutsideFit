// Nutrition by API Ninjas — natural-language meal parsing.
// Note: the free tier redacts calories/macros on some fields; we surface
// whatever numbers come back and label everything as an estimate in the UI.

import { rapidFetch } from "./rapid";
import { cached, TTL } from "./cache";
import type { FoodItem } from "@/lib/types";

const HOST = "nutrition-by-api-ninjas.p.rapidapi.com";
const SERVICE = "api_ninjas";

interface NinjasItem {
  name: string;
  calories?: number | string;
  serving_size_g?: number | string;
  fat_total_g?: number | string;
  fat_saturated_g?: number | string;
  protein_g?: number | string;
  sodium_mg?: number | string;
  potassium_mg?: number | string;
  cholesterol_mg?: number | string;
  carbohydrates_total_g?: number | string;
  fiber_g?: number | string;
  sugar_g?: number | string;
}

export async function parseMeal(query: string): Promise<{ items: FoodItem[]; totals: FoodItem }> {
  return cached(SERVICE, "nutrition", { query }, TTL.nutritionParse, async () => {
    const raw = await rapidFetch<NinjasItem[] | { items: NinjasItem[] }>({
      service: SERVICE,
      host: HOST,
      path: "/v1/nutrition",
      query: { query },
    });
    const list = Array.isArray(raw) ? raw : (raw.items ?? []);
    const items: FoodItem[] = list.map((it) => ({
      source: "api_ninjas" as const,
      name: it.name,
      servingSize: it.serving_size_g ? `${Math.round(num(it.serving_size_g))} g` : undefined,
      servings: 1,
      calories: num(it.calories),
      protein_g: num(it.protein_g),
      carbs_g: num(it.carbohydrates_total_g),
      fat_g: num(it.fat_total_g),
      fiber_g: num(it.fiber_g),
      sugar_g: num(it.sugar_g),
      sodium_mg: num(it.sodium_mg),
      raw: it,
    }));

    const totals: FoodItem = {
      source: "api_ninjas",
      name: query,
      servings: 1,
      calories: sum(items, "calories"),
      protein_g: sum(items, "protein_g"),
      carbs_g: sum(items, "carbs_g"),
      fat_g: sum(items, "fat_g"),
      fiber_g: sum(items, "fiber_g"),
      sugar_g: sum(items, "sugar_g"),
      sodium_mg: sum(items, "sodium_mg"),
    };
    return { items, totals };
  });
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}
function sum(items: FoodItem[], key: keyof FoodItem): number {
  return Math.round(items.reduce((s, i) => s + (Number(i[key]) || 0), 0) * 10) / 10;
}
