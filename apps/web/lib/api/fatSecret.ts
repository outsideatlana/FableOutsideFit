// FatSecret4 API — recipe nutrition lookup (recipe.get.v2 by id).

import { rapidFetch } from "./rapid";
import { cached, TTL } from "./cache";
import type { Recipe } from "@/lib/types";

const HOST = "fatsecret4.p.rapidapi.com";
const SERVICE = "fatsecret4";

export async function getRecipe(recipeId: string): Promise<Recipe> {
  return cached(SERVICE, "recipe.get.v2", { recipeId }, TTL.recipe, async () => {
    const raw = await rapidFetch<Record<string, unknown>>({
      service: SERVICE,
      host: HOST,
      path: "/rest/server.api",
      query: { recipe_id: recipeId, format: "json", method: "recipe.get.v2" },
    });
    return normalizeRecipe(raw, recipeId);
  });
}

function normalizeRecipe(raw: Record<string, unknown>, recipeId: string): Recipe {
  const r = ((raw.recipe ?? raw) ?? {}) as Record<string, unknown>;
  const servingsObj = ((r.serving_sizes as Record<string, unknown>)?.serving ?? {}) as Record<string, unknown>;

  const ingredientsRoot = (r.ingredients as Record<string, unknown>)?.ingredient;
  const ingredients = arr(ingredientsRoot).map((i) => {
    const it = (i ?? {}) as Record<string, unknown>;
    return String(it.ingredient_description ?? it.food_name ?? it.name ?? i);
  });

  const directionsRoot = (r.directions as Record<string, unknown>)?.direction;
  const instructions = arr(directionsRoot)
    .sort((a, b) => num((a as Record<string, unknown>)?.direction_number) - num((b as Record<string, unknown>)?.direction_number))
    .map((d) => String((d as Record<string, unknown>)?.direction_description ?? d));

  return {
    source: "fatsecret4",
    recipeId: String(r.recipe_id ?? recipeId),
    name: String(r.recipe_name ?? r.name ?? "Recipe"),
    servings: num(r.number_of_servings) || 1,
    caloriesPerServing: num(servingsObj.calories),
    protein_g: num(servingsObj.protein),
    carbs_g: num(servingsObj.carbohydrate),
    fat_g: num(servingsObj.fat),
    ingredients,
    instructions,
    raw,
  };
}

function arr(v: unknown): unknown[] {
  if (Array.isArray(v)) return v;
  if (v !== undefined && v !== null) return [v];
  return [];
}
function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}
