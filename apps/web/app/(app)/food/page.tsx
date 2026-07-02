"use client";

// Food page: MyFitnessPal2 keyword search, API Ninjas natural-language meal
// parsing, FatSecret recipe lookup, custom foods, and today's meal log.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart2, Plus, Search, Trash2 } from "lucide-react";
import { Btn, Card, Chip, EmptyState, Input, Notice, PageTitle, PillGroup, SectionTitle, Spinner, C } from "@/components/ui";
import { addMealLog, deleteMealLog, getMealLogs, saveFoodItem } from "@/lib/data";
import { MEAL_TYPES, type FoodItem, type MealType, type Recipe } from "@/lib/types";

type Tab = "search" | "describe" | "recipe" | "custom";

interface MealRow {
  id: string;
  meal_type: string;
  food_name: string;
  servings: number;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
}

export default function FoodPage() {
  const [tab, setTab] = useState<Tab>("search");
  const [mealType, setMealType] = useState<MealType>("breakfast");
  const [meals, setMeals] = useState<MealRow[]>([]);
  const [flash, setFlash] = useState<string | null>(null);

  const load = useCallback(async () => {
    setMeals(await getMealLogs() as MealRow[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const logFood = async (f: FoodItem, servings = 1) => {
    await addMealLog({
      meal_type: mealType,
      food_name: f.brand ? `${f.name} (${f.brand})` : f.name,
      serving_size: f.servingSize,
      servings,
      calories: (f.calories || 0) * servings,
      protein_g: (f.protein_g || 0) * servings,
      carbs_g: (f.carbs_g || 0) * servings,
      fat_g: (f.fat_g || 0) * servings,
      fiber_g: (f.fiber_g || 0) * servings,
      sugar_g: (f.sugar_g || 0) * servings,
      sodium_mg: (f.sodium_mg || 0) * servings,
      raw_data: f.raw ?? null,
    });
    setFlash(`Added to ${mealType}: ${f.name}`);
    setTimeout(() => setFlash(null), 2000);
    void load();
  };

  const byMeal = MEAL_TYPES.map((mt) => ({
    type: mt,
    items: meals.filter((m) => m.meal_type === mt),
  }));
  const totalCal = Math.round(meals.reduce((s, m) => s + (Number(m.calories) || 0), 0));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <PageTitle>Food</PageTitle>
        <Link href="/nutrition">
          <Btn small variant="outline"><BarChart2 size={12} /> Nutrition dashboard</Btn>
        </Link>
      </div>

      {/* Meal type target */}
      <Card className="flex items-center gap-3 flex-wrap">
        <span className="text-xs uppercase tracking-widest" style={{ color: C.mute }}>Adding to</span>
        <PillGroup color={C.green}
          options={MEAL_TYPES.map((m) => ({ label: m[0].toUpperCase() + m.slice(1), value: m }))}
          value={mealType} onChange={setMealType} />
      </Card>

      {flash && <Notice>{flash}</Notice>}

      <PillGroup color={C.blue} options={[
        { label: "Search foods", value: "search" },
        { label: "Describe a meal", value: "describe" },
        { label: "Recipe lookup", value: "recipe" },
        { label: "Custom food", value: "custom" },
      ]} value={tab} onChange={setTab} />

      {tab === "search" && <SearchTab onAdd={logFood} />}
      {tab === "describe" && <DescribeTab onAdd={logFood} />}
      {tab === "recipe" && <RecipeTab onAdd={logFood} />}
      {tab === "custom" && <CustomTab onAdd={logFood} />}

      {/* Today's log */}
      <div>
        <SectionTitle action={<span className="text-sm font-bold" style={{ color: C.orange }}>{totalCal} kcal</span>}>
          Today&apos;s meal log
        </SectionTitle>
        {meals.length === 0 ? (
          <EmptyState title="Nothing logged yet today" sub="Search a food or describe your meal above." />
        ) : (
          <div className="space-y-3">
            {byMeal.filter((g) => g.items.length > 0).map((g) => (
              <Card key={g.type}>
                <div className="text-xs uppercase tracking-widest mb-2" style={{ color: C.mute }}>{g.type}</div>
                <div className="space-y-2">
                  {g.items.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate" style={{ color: C.ink }}>{m.food_name}</div>
                        <div className="text-xs" style={{ color: C.mute }}>
                          {m.servings !== 1 ? `${m.servings}× · ` : ""}
                          P {Math.round(Number(m.protein_g) || 0)}g · C {Math.round(Number(m.carbs_g) || 0)}g · F {Math.round(Number(m.fat_g) || 0)}g
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-bold" style={{ color: C.orange }}>
                          {Math.round(Number(m.calories) || 0)}
                        </span>
                        <button onClick={async () => { await deleteMealLog(m.id); void load(); }} className="cursor-pointer">
                          <Trash2 size={13} style={{ color: C.mute }} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FoodResult({ f, onAdd, estimate }: { f: FoodItem; onAdd: (f: FoodItem, servings: number) => void; estimate?: boolean }) {
  const [servings, setServings] = useState("1");
  return (
    <Card className="flex items-center gap-3 flex-wrap">
      <div className="flex-1 min-w-40">
        <div className="text-sm font-semibold" style={{ color: C.ink }}>{f.name}</div>
        <div className="text-xs" style={{ color: C.mute }}>
          {[f.brand, f.servingSize].filter(Boolean).join(" · ")}
        </div>
        <div className="text-xs mt-1" style={{ color: C.ink2 }}>
          <span style={{ color: C.orange }}>{Math.round(f.calories)} kcal</span>
          {" · "}P {f.protein_g}g · C {f.carbs_g}g · F {f.fat_g}g
          {estimate && <Chip label="estimate" color={C.amber} />}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <input value={servings} onChange={(e) => setServings(e.target.value)} type="number" min="0.25" step="0.25"
          className="w-16 px-2 py-1 rounded text-sm outline-none text-center"
          style={{ background: C.card2, border: `1px solid ${C.border}`, color: C.ink }} />
        <Btn small onClick={() => onAdd(f, Number(servings) || 1)}><Plus size={11} /> Add</Btn>
      </div>
    </Card>
  );
}

function SearchTab({ onAdd }: { onAdd: (f: FoodItem, s: number) => void }) {
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const run = async (p = 1) => {
    if (!keyword.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/nutrition/search?keyword=${encodeURIComponent(keyword)}&page=${p}`);
      const json = await res.json();
      if (json.error) setError(json.error);
      else {
        setFoods(json.foods);
        setPage(p);
        setSearched(true);
      }
    } catch {
      setError("Food search is unavailable right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void run(1); }}>
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: C.mute }} />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)}
            placeholder='Search branded foods, e.g. "oreo"...'
            className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: C.card, border: `1px solid ${C.border}`, color: C.ink }} />
        </div>
        <Btn type="submit" disabled={loading}>{loading ? "..." : "Search"}</Btn>
      </form>
      {error && <Notice tone="warn">{error}</Notice>}
      {loading && <Spinner label="Searching foods..." />}
      {!loading && searched && foods.length === 0 && !error && (
        <EmptyState title="No matches" sub="Try a different keyword, or add it as a custom food." />
      )}
      {foods.map((f, i) => <FoodResult key={i} f={f} onAdd={onAdd} />)}
      {foods.length > 0 && (
        <div className="flex justify-center gap-2">
          {page > 1 && <Btn small variant="ghost" onClick={() => run(page - 1)}>← Prev</Btn>}
          <span className="text-xs self-center" style={{ color: C.mute }}>Page {page}</span>
          <Btn small variant="ghost" onClick={() => run(page + 1)}>Next →</Btn>
        </div>
      )}
    </div>
  );
}

function DescribeTab({ onAdd }: { onAdd: (f: FoodItem, s: number) => void }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<FoodItem[]>([]);
  const [totals, setTotals] = useState<FoodItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setItems([]);
    setTotals(null);
    try {
      const res = await fetch(`/api/nutrition/parse?query=${encodeURIComponent(query)}`);
      const json = await res.json();
      if (json.error) setError(json.error);
      else {
        setItems(json.items);
        setTotals(json.totals);
      }
    } catch {
      setError("Meal parsing is unavailable right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <Notice>
        Describe a meal in plain English — e.g. &quot;2 eggs and toast&quot;, &quot;chicken rice bowl&quot;,
        &quot;1lb brisket with fries&quot;. Results are <b>estimates</b>; adjust servings before saving.
      </Notice>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="protein shake with banana..."
          className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none"
          style={{ background: C.card, border: `1px solid ${C.border}`, color: C.ink }} />
        <Btn type="submit" disabled={loading}>{loading ? "..." : "Parse"}</Btn>
      </form>
      {error && <Notice tone="warn">{error}</Notice>}
      {loading && <Spinner label="Estimating nutrition..." />}
      {totals && items.length > 1 && <FoodResult f={{ ...totals, name: `Whole meal: ${totals.name}` }} onAdd={onAdd} estimate />}
      {items.map((f, i) => <FoodResult key={i} f={f} onAdd={onAdd} estimate />)}
    </div>
  );
}

function RecipeTab({ onAdd }: { onAdd: (f: FoodItem, s: number) => void }) {
  const [recipeId, setRecipeId] = useState("");
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  const run = async () => {
    if (!recipeId.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/nutrition/recipe?id=${encodeURIComponent(recipeId.trim())}`);
      const json = await res.json();
      if (json.error) setError(json.error);
      else setRecipe(json.recipe);
    } catch {
      setError("Recipe lookup is unavailable right now.");
    } finally {
      setLoading(false);
    }
  };

  const saveRecipe = async () => {
    if (!recipe) return;
    await saveFoodItem({
      source: "fatsecret",
      external_id: recipe.recipeId,
      name: recipe.name,
      serving_size: "1 serving",
      calories: recipe.caloriesPerServing,
      protein_g: recipe.protein_g,
      carbs_g: recipe.carbs_g,
      fat_g: recipe.fat_g,
      raw_data: recipe.raw ?? null,
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="space-y-3">
      <Notice>Look up a FatSecret recipe by its ID (e.g. 91) to get per-serving nutrition.</Notice>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <input value={recipeId} onChange={(e) => setRecipeId(e.target.value)}
          placeholder="Recipe ID, e.g. 91"
          className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none"
          style={{ background: C.card, border: `1px solid ${C.border}`, color: C.ink }} />
        <Btn type="submit" disabled={loading}>{loading ? "..." : "Look up"}</Btn>
      </form>
      {error && <Notice tone="warn">{error}</Notice>}
      {loading && <Spinner label="Fetching recipe..." />}
      {recipe && (
        <Card className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-bold" style={{ color: C.ink }}>{recipe.name}</div>
              <div className="text-xs mt-0.5" style={{ color: C.mute }}>{recipe.servings} servings</div>
            </div>
            <div className="text-right">
              <div className="text-xl font-black" style={{ color: C.orange }}>{recipe.caloriesPerServing}</div>
              <div className="text-xs" style={{ color: C.mute }}>kcal / serving</div>
            </div>
          </div>
          <div className="text-xs" style={{ color: C.ink2 }}>
            P {recipe.protein_g}g · C {recipe.carbs_g}g · F {recipe.fat_g}g per serving
          </div>
          {recipe.ingredients.length > 0 && (
            <div>
              <div className="text-xs uppercase tracking-widest mb-1" style={{ color: C.mute }}>Ingredients</div>
              <ul className="text-sm space-y-0.5" style={{ color: C.ink2 }}>
                {recipe.ingredients.map((ing, i) => <li key={i}>• {ing}</li>)}
              </ul>
            </div>
          )}
          {recipe.instructions.length > 0 && (
            <div>
              <div className="text-xs uppercase tracking-widest mb-1" style={{ color: C.mute }}>Preparation</div>
              <ol className="text-sm space-y-0.5 list-decimal list-inside" style={{ color: C.ink2 }}>
                {recipe.instructions.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </div>
          )}
          <div className="flex gap-2">
            <Btn small onClick={() => onAdd({
              source: "fatsecret", name: recipe.name, servings: 1,
              servingSize: "1 serving",
              calories: recipe.caloriesPerServing, protein_g: recipe.protein_g,
              carbs_g: recipe.carbs_g, fat_g: recipe.fat_g, raw: recipe.raw,
            }, 1)}>
              <Plus size={11} /> Add 1 serving to log
            </Btn>
            <Btn small variant="outline" onClick={saveRecipe}>{savedMsg ? "Saved!" : "Save to favorites"}</Btn>
          </div>
        </Card>
      )}
    </div>
  );
}

function CustomTab({ onAdd }: { onAdd: (f: FoodItem, s: number) => void }) {
  const [name, setName] = useState("");
  const [cal, setCal] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [save, setSave] = useState(true);

  const add = async () => {
    if (!name.trim() || !cal) return;
    const f: FoodItem = {
      source: "custom", name: name.trim(), servings: 1,
      calories: Number(cal) || 0, protein_g: Number(protein) || 0,
      carbs_g: Number(carbs) || 0, fat_g: Number(fat) || 0,
    };
    if (save) {
      await saveFoodItem({
        source: "custom", name: f.name, calories: f.calories,
        protein_g: f.protein_g, carbs_g: f.carbs_g, fat_g: f.fat_g,
      });
    }
    onAdd(f, 1);
    setName(""); setCal(""); setProtein(""); setCarbs(""); setFat("");
  };

  return (
    <Card className="space-y-3">
      <Input label="Food name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Homemade chili" />
      <div className="grid grid-cols-4 gap-3">
        <Input label="Calories" type="number" value={cal} onChange={(e) => setCal(e.target.value)} />
        <Input label="Protein (g)" type="number" value={protein} onChange={(e) => setProtein(e.target.value)} />
        <Input label="Carbs (g)" type="number" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
        <Input label="Fat (g)" type="number" value={fat} onChange={(e) => setFat(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: C.mute }}>
        <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} />
        Save to my foods for reuse
      </label>
      <Btn small onClick={add} disabled={!name.trim() || !cal}><Plus size={11} /> Add to log</Btn>
    </Card>
  );
}
