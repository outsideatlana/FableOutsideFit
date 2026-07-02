// MyFitnessPal2 API — branded/keyword food search.

import { rapidFetch } from "./rapid";
import { cached, TTL } from "./cache";
import type { FoodItem } from "@/lib/types";

const HOST = "myfitnesspal2.p.rapidapi.com";
const SERVICE = "myfitnesspal2";

export async function searchFoods(keyword: string, page = 1): Promise<{ foods: FoodItem[]; page: number }> {
  return cached(SERVICE, "searchByKeyword", { keyword, page }, TTL.foodSearch, async () => {
    const raw = await rapidFetch<unknown>({
      service: SERVICE,
      host: HOST,
      path: "/searchByKeyword",
      query: { keyword, page },
    });
    return { foods: normalizeResults(raw), page };
  });
}

/** MFP responses vary; walk plausible shapes and normalize each item. */
function normalizeResults(raw: unknown): FoodItem[] {
  const root = (raw ?? {}) as Record<string, unknown>;
  let items: unknown[] = [];
  if (Array.isArray(raw)) items = raw;
  else if (Array.isArray(root.items)) items = root.items;
  else if (Array.isArray(root.data)) items = root.data;
  else if (Array.isArray(root.results)) items = root.results;
  else if (root.data && typeof root.data === "object") {
    const d = root.data as Record<string, unknown>;
    if (Array.isArray(d.items)) items = d.items;
  }

  return items.map((entry) => {
    const e = (entry ?? {}) as Record<string, unknown>;
    // items are often nested under `item` or `food`
    const it = ((e.item ?? e.food ?? e) ?? {}) as Record<string, unknown>;
    const nutrition = ((it.nutritional_contents ?? it.nutrition ?? it) ?? {}) as Record<string, unknown>;
    const energy = (nutrition.energy ?? {}) as Record<string, unknown>;
    const serving = (it.serving_sizes as unknown[] | undefined)?.[0] as Record<string, unknown> | undefined;

    return {
      source: "myfitnesspal2" as const,
      externalId: str(it.id ?? it.item_id ?? e.id),
      name: str(it.description ?? it.name ?? it.title) ?? "Unknown food",
      brand: str(it.brand_name ?? it.brand),
      servingSize: serving
        ? `${serving.value ?? 1} ${str(serving.unit) ?? "serving"}`
        : str(it.serving_size),
      servings: 1,
      calories: num(energy.value ?? nutrition.calories ?? it.calories),
      protein_g: num(nutrition.protein ?? it.protein),
      carbs_g: num(nutrition.carbohydrates ?? nutrition.carbs ?? it.carbs),
      fat_g: num(nutrition.fat ?? it.fat),
      fiber_g: num(nutrition.fiber ?? it.fiber),
      sugar_g: num(nutrition.sugar ?? it.sugar),
      sodium_mg: num(nutrition.sodium ?? it.sodium),
      raw: entry,
    };
  }).filter((f) => f.name !== "Unknown food" || f.calories > 0);
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.length > 0 ? v : typeof v === "number" ? String(v) : undefined;
}
function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}
