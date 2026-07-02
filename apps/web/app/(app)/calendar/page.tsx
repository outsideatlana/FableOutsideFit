"use client";

// History: month calendar of training days + per-day detail (workouts, food
// totals, health metrics, notes).

import { useCallback, useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Card, PageTitle, Spinner, C } from "@/components/ui";
import { supabaseBrowser } from "@/lib/supabase/client";
import { todayStr } from "@/lib/dates";

interface DayDetail {
  workouts: { name: string; status: string; reps: number | null; sets: number | null; distance: number | null; cals: number }[];
  eaten: number;
  protein: number;
  burned: number;
  waterMl: number;
  weightKg: number | null;
  notes: string[];
  muscles: string[];
}

interface CalendarWorkoutRow {
  date: string;
  status: string;
  completed_reps: number | null;
  completed_sets: number | null;
  completed_distance: number | null;
  calories_burned_estimate: number | null;
  notes: string | null;
  exercises: { name?: string; target_muscles?: string[] } | null;
}

interface CalendarMealRow {
  calories: number | string | null;
  protein_g: number | string | null;
}

interface CalendarHealthRow {
  water_ml: number | string | null;
  weight_kg: number | string | null;
  notes: string | null;
}

export default function CalendarPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-based
  const [selected, setSelected] = useState(todayStr());
  const [dayStatus, setDayStatus] = useState<Map<string, "completed" | "partial" | "missed">>(new Map());
  const [detail, setDetail] = useState<DayDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

  const loadMonth = useCallback(async () => {
    setLoading(true);
    const from = `${monthKey}-01`;
    const to = `${monthKey}-31`;
    const { data } = await supabaseBrowser()
      .from("workout_logs").select("date, status").gte("date", from).lte("date", to);
    const map = new Map<string, "completed" | "partial" | "missed">();
    const byDate = new Map<string, string[]>();
    for (const row of (data ?? []) as Pick<CalendarWorkoutRow, "date" | "status">[]) {
      byDate.set(row.date, [...(byDate.get(row.date) ?? []), row.status]);
    }
    for (const [date, statuses] of byDate) {
      const done = statuses.filter((s) => s === "completed").length;
      map.set(date, done === statuses.length ? "completed" : done > 0 ? "partial" : "missed");
    }
    setDayStatus(map);
    setLoading(false);
  }, [monthKey]);

  const loadDay = useCallback(async (date: string) => {
    const supa = supabaseBrowser();
    const [w, m, h] = await Promise.all([
      supa.from("workout_logs").select("status, completed_reps, completed_sets, completed_distance, calories_burned_estimate, notes, exercises(name, target_muscles)").eq("date", date),
      supa.from("meal_logs").select("calories, protein_g").eq("date", date),
      supa.from("health_logs").select("water_ml, weight_kg, notes").eq("date", date).maybeSingle(),
    ]);
    const workouts = (w.data ?? []) as CalendarWorkoutRow[];
    const meals = (m.data ?? []) as CalendarMealRow[];
    const health = h.data as CalendarHealthRow | null;
    const muscles = new Set<string>();
    for (const row of workouts) {
      const ex = row.exercises;
      for (const mm of ex?.target_muscles ?? []) muscles.add(mm);
    }
    setDetail({
      workouts: workouts.map((row) => ({
        name: row.exercises?.name ?? "Exercise",
        status: row.status,
        reps: row.completed_reps,
        sets: row.completed_sets,
        distance: row.completed_distance,
        cals: Math.round(Number(row.calories_burned_estimate) || 0),
      })),
      eaten: Math.round(meals.reduce((s, r) => s + (Number(r.calories) || 0), 0)),
      protein: Math.round(meals.reduce((s, r) => s + (Number(r.protein_g) || 0), 0)),
      burned: Math.round(workouts.reduce((s, r) => s + (Number(r.calories_burned_estimate) || 0), 0)),
      waterMl: Number(health?.water_ml) || 0,
      weightKg: health?.weight_kg ? Number(health.weight_kg) : null,
      notes: [health?.notes, ...workouts.map((r) => r.notes)].filter((n): n is string => !!n && !n.startsWith("target:")),
      muscles: [...muscles],
    });
  }, []);

  useEffect(() => { void loadMonth(); }, [loadMonth]);
  useEffect(() => { void loadDay(selected); }, [selected, loadDay]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();
  const monthName = new Date(year, month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <PageTitle>History</PageTitle>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="cursor-pointer"><ChevronLeft size={18} style={{ color: C.mute }} /></button>
          <span className="font-bold" style={{ color: C.ink }}>{monthName}</span>
          <button onClick={nextMonth} className="cursor-pointer"><ChevronRight size={18} style={{ color: C.mute }} /></button>
        </div>
        {loading ? <Spinner /> : (
          <>
            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <div key={i} className="text-xs py-1" style={{ color: C.mute }}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstWeekday }).map((_, i) => <div key={`pad${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
                const dateStr = `${monthKey}-${String(d).padStart(2, "0")}`;
                const status = dayStatus.get(dateStr);
                const isSelected = selected === dateStr;
                return (
                  <button key={d} onClick={() => setSelected(dateStr)}
                    className="aspect-square rounded-lg text-sm font-semibold flex items-center justify-center transition-all cursor-pointer"
                    style={{
                      background: isSelected ? C.blue
                        : status === "completed" ? C.green + "25"
                        : status === "partial" ? C.amber + "20"
                        : status === "missed" ? C.red + "15" : "transparent",
                      color: isSelected ? "#fff"
                        : status === "completed" ? C.green
                        : status === "partial" ? C.amber
                        : status === "missed" ? C.red + "aa" : C.mute,
                      border: isSelected ? `1px solid ${C.blue}` : "1px solid transparent",
                    }}>
                    {d}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </Card>

      {detail && (
        <Card className="space-y-4">
          <div className="font-bold" style={{ color: C.ink }}>
            {new Date(selected + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-lg font-black" style={{ color: C.orange }}>{detail.eaten.toLocaleString()}</div>
              <div className="text-xs" style={{ color: C.mute }}>kcal eaten</div>
            </div>
            <div>
              <div className="text-lg font-black" style={{ color: C.green }}>{detail.burned}</div>
              <div className="text-xs" style={{ color: C.mute }}>kcal burned</div>
            </div>
            <div>
              <div className="text-lg font-black" style={{ color: C.blue }}>{detail.protein}g</div>
              <div className="text-xs" style={{ color: C.mute }}>protein</div>
            </div>
          </div>

          {detail.workouts.length > 0 && (
            <div className="border-t pt-3 space-y-2" style={{ borderColor: C.border }}>
              <div className="text-xs font-semibold" style={{ color: C.mute }}>EXERCISES</div>
              {detail.workouts.map((w, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  {w.status === "completed"
                    ? <Check size={12} style={{ color: C.green }} />
                    : <X size={12} style={{ color: C.red + "aa" }} />}
                  <span style={{ color: C.ink2 }}>
                    {w.name}
                    {w.sets ? ` ${w.sets} sets` : ""}
                    {w.reps ? ` · ${w.reps} reps` : ""}
                    {w.distance ? ` · ${w.distance} mi` : ""}
                    {w.cals ? ` · ~${w.cals} kcal` : ""}
                  </span>
                </div>
              ))}
            </div>
          )}

          {detail.muscles.length > 0 && (
            <div className="text-xs" style={{ color: C.mute }}>
              Muscles: <span className="capitalize" style={{ color: C.ink2 }}>{detail.muscles.join(", ")}</span>
            </div>
          )}
          {(detail.waterMl > 0 || detail.weightKg) && (
            <div className="text-xs" style={{ color: C.mute }}>
              {detail.waterMl > 0 && <>Water: <span style={{ color: C.cyan }}>{Math.round(detail.waterMl / 29.5735)} oz</span> </>}
              {detail.weightKg && <>· Weight: <span style={{ color: C.blue }}>{Math.round(detail.weightKg * 2.20462)} lbs</span></>}
            </div>
          )}
          {detail.notes.length > 0 && (
            <div className="text-xs italic" style={{ color: C.mute }}>{detail.notes.join(" · ")}</div>
          )}
        </Card>
      )}
    </div>
  );
}
