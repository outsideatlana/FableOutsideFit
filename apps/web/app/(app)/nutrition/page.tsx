"use client";

// Nutrition dashboard: today's totals vs targets + weekly trend.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Flame, Plus, Search, Target } from "lucide-react";
import {
  BarChart, Bar as RBar, ResponsiveContainer, Tooltip, XAxis,
} from "recharts";
import { Btn, Card, MetricCard, ProgressRing, PageTitle, Spinner, EmptyState, C } from "@/components/ui";
import { getMealLogs, getProfile, getRecentActivity } from "@/lib/data";
import { shortDate, todayStr } from "@/lib/dates";
import { bmrMifflin, macroSplit, targetCalories, tdee } from "@/lib/calc";

export default function NutritionPage() {
  const [loading, setLoading] = useState(true);
  const [meals, setMeals] = useState<Record<string, unknown>[]>([]);
  const [week, setWeek] = useState<{ day: string; cal: number }[]>([]);
  const [burned, setBurned] = useState(0);
  const [targets, setTargets] = useState({ calories: 2000, protein: 150, carbs: 225, fat: 60 });

  useEffect(() => {
    void (async () => {
      const [m, recent, p] = await Promise.all([getMealLogs(), getRecentActivity(7), getProfile()]);
      setMeals(m as Record<string, unknown>[]);

      const byDay = new Map<string, number>();
      for (const day of recent.days) byDay.set(day, 0);
      for (const meal of recent.meals) {
        byDay.set(meal.date, (byDay.get(meal.date) ?? 0) + (Number(meal.calories) || 0));
      }
      setWeek(recent.days.map((d) => ({ day: shortDate(d), cal: Math.round(byDay.get(d) ?? 0) })));
      setBurned(Math.round(
        recent.workouts.filter((w) => w.date === todayStr())
          .reduce((s, w) => s + (Number(w.calories_burned_estimate) || 0), 0)
      ));

      if (p?.weight_kg && p.height_cm && p.age) {
        const t = targetCalories(
          tdee(bmrMifflin(Number(p.weight_kg), Number(p.height_cm), p.age, p.gender ?? "male"), p.activity_level ?? "moderate"),
          p.fitness_goal ?? "general_fitness"
        );
        const macros = macroSplit(t, Number(p.weight_kg), p.fitness_goal ?? "general_fitness");
        setTargets({ calories: Math.round(t), protein: macros.protein_g, carbs: macros.carbs_g, fat: macros.fat_g });
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner label="Loading nutrition..." />;

  const sum = (key: string) => meals.reduce((s, m) => s + (Number(m[key]) || 0), 0);
  const eaten = Math.round(sum("calories"));
  const protein = sum("protein_g"), carbs = sum("carbs_g"), fat = sum("fat_g");
  const fiber = sum("fiber_g"), sugar = sum("sugar_g"), sodium = sum("sodium_mg");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <PageTitle>Nutrition</PageTitle>
        <div className="flex gap-2">
          <Link href="/food"><Btn small variant="outline"><Search size={12} /> Search Food</Btn></Link>
          <Link href="/food"><Btn small><Plus size={12} /> Log Meal</Btn></Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <MetricCard label="Eaten" value={eaten} unit="kcal" color={C.orange} icon={Flame} />
        <MetricCard label="Remaining" value={Math.max(0, targets.calories - eaten + burned)} unit="kcal" color={C.green} icon={Target} />
        <MetricCard label="Burned" value={burned} unit="kcal" color={C.blue} icon={Activity} />
      </div>

      <Card className="space-y-4">
        <div className="font-bold" style={{ color: C.ink }}>Macronutrients</div>
        <div className="grid grid-cols-3 gap-4 text-center mb-2">
          {[
            { label: "Protein", val: protein, goal: targets.protein, color: C.blue },
            { label: "Carbs", val: carbs, goal: targets.carbs, color: C.purple },
            { label: "Fat", val: fat, goal: targets.fat, color: C.orange },
          ].map((m) => (
            <div key={m.label} className="flex flex-col items-center gap-2">
              <ProgressRing pct={(m.val / m.goal) * 100} color={m.color} size={64} stroke={5}>
                <span className="text-xs font-bold" style={{ color: m.color }}>{Math.round(m.val)}g</span>
              </ProgressRing>
              <div>
                <div className="text-xs font-semibold" style={{ color: C.ink2 }}>{m.label}</div>
                <div className="text-xs" style={{ color: C.mute }}>/ {m.goal}g</div>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3 pt-3 border-t" style={{ borderColor: C.border }}>
          {[
            { label: "Fiber", val: `${Math.round(fiber)}g`, color: C.green },
            { label: "Sugar", val: `${Math.round(sugar)}g`, color: C.amber },
            { label: "Sodium", val: `${Math.round(sodium).toLocaleString()}mg`, color: C.red },
          ].map((m) => (
            <div key={m.label} className="text-center">
              <div className="text-sm font-semibold" style={{ color: m.color }}>{m.val}</div>
              <div className="text-xs" style={{ color: C.mute }}>{m.label}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="font-bold mb-4" style={{ color: C.ink }}>This Week&apos;s Calories</div>
        <ResponsiveContainer width="100%" height={130}>
          <BarChart data={week} barSize={24}>
            <XAxis dataKey="day" tick={{ fill: C.mute, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, color: C.ink }}
              cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <RBar dataKey="cal" fill={C.orange} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {meals.length === 0 && (
        <EmptyState title="No meals logged today"
          sub="Head to Food to search, describe a meal, or add a recipe."
          action={<Link href="/food"><Btn small>Log your first meal</Btn></Link>} />
      )}
    </div>
  );
}
