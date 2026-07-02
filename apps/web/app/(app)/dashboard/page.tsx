"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Apple, Brain, Check, ChevronRight, Droplets, Heart, Play, Plus } from "lucide-react";
import { Btn, Card, Chip, MacroBar, ProgressRing, Bar, Spinner, EmptyState, C } from "@/components/ui";
import {
  computeStreak, deleteWorkoutLog, getMealLogs, getProfile, getRecentActivity,
  getHealthLog, getWorkoutLogs, updateWorkoutLog, upsertHealthLog,
  type ProfileRow, type WorkoutLogRow,
} from "@/lib/data";
import { prettyDate, todayStr } from "@/lib/dates";
import { caloriesBurned, estimateRepDuration, macroSplit, targetCalories, tdee, bmrMifflin, waterTargetMl } from "@/lib/calc";
import { FITNESS_GOAL_OPTIONS } from "@/lib/profile-goals";

interface Targets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
}

const EX_COLORS = [C.blue, C.purple, C.green, C.orange, C.cyan, C.amber];

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [logs, setLogs] = useState<WorkoutLogRow[]>([]);
  const [meals, setMeals] = useState<{ calories: number | null; protein_g: number | null; carbs_g: number | null; fat_g: number | null }[]>([]);
  const [waterMl, setWaterMl] = useState(0);
  const [streak, setStreak] = useState(0);
  const [targets, setTargets] = useState<Targets | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [p, w, m, h, recent] = await Promise.all([
      getProfile(),
      getWorkoutLogs(),
      getMealLogs(),
      getHealthLog(),
      getRecentActivity(60),
    ]);
    setProfile(p);
    setLogs(w);
    setMeals(m as never[]);
    setWaterMl((h?.water_ml as number) ?? 0);
    setStreak(computeStreak(recent.workouts as { date: string; status: string }[]));

    if (p?.weight_kg && p.height_cm && p.age) {
      const primaryGoal = p.primary_fitness_goal ?? p.fitness_goal ?? "general_fitness";
      const bmr = bmrMifflin(Number(p.weight_kg), Number(p.height_cm), p.age, p.gender ?? "male");
      const t = targetCalories(tdee(bmr, p.activity_level ?? "moderate"), primaryGoal);
      const macros = macroSplit(t, Number(p.weight_kg), primaryGoal);
      setTargets({
        calories: Math.round(t),
        protein: macros.protein_g,
        carbs: macros.carbs_g,
        fat: macros.fat_g,
        waterMl: waterTargetMl(Number(p.weight_kg)),
      });
    } else {
      setTargets({ calories: 2000, protein: 150, carbs: 225, fat: 60, waterMl: 2500 });
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const markComplete = async (log: WorkoutLogRow) => {
    const weightKg = Number(profile?.weight_kg) || 75;
    const duration = log.completed_duration_seconds
      ?? estimateRepDuration(log.completed_reps ?? 30);
    const cals = Math.round(caloriesBurned(log.exercises?.exercise_type ?? "reps", duration, weightKg));
    await updateWorkoutLog(log.id, {
      status: "completed",
      calories_burned_estimate: log.calories_burned_estimate ?? cals,
      completed_duration_seconds: duration,
    });
    void load();
  };

  const addWater = async (oz: number) => {
    const next = waterMl + Math.round(oz * 29.5735);
    setWaterMl(next);
    await upsertHealthLog(todayStr(), { water_ml: next });
  };

  if (loading) return <Spinner label="Loading your day..." />;

  const calEaten = Math.round(meals.reduce((s, m) => s + (Number(m.calories) || 0), 0));
  const protein = meals.reduce((s, m) => s + (Number(m.protein_g) || 0), 0);
  const carbs = meals.reduce((s, m) => s + (Number(m.carbs_g) || 0), 0);
  const fat = meals.reduce((s, m) => s + (Number(m.fat_g) || 0), 0);
  const calBurned = Math.round(logs.reduce((s, l) => s + (Number(l.calories_burned_estimate) || 0), 0));
  const t = targets!;
  const calRemaining = t.calories - calEaten + calBurned;
  const waterOz = Math.round(waterMl / 29.5735);
  const waterGoalOz = Math.round(t.waterMl / 29.5735);
  const needsProfile = !profile?.weight_kg || !profile?.height_cm || !profile?.age;
  const selectedGoals = profile?.fitness_goals?.length ? profile.fitness_goals : profile?.fitness_goal ? [profile.fitness_goal] : [];
  const goalLabel = (goal: string) => FITNESS_GOAL_OPTIONS.find((g) => g.value === goal)?.label ?? goal.replace(/_/g, " ");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <div className="text-xs uppercase tracking-widest mb-1" style={{ color: C.mute }}>{prettyDate()}</div>
          <h1 className="text-2xl font-black" style={{ color: C.ink }}>
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}
            {profile?.display_name ? `, ${profile.display_name.split(" ")[0]}` : ""} 👋
          </h1>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold"
          style={{ background: C.amber + "20", color: C.amber }}>
          🔥 {streak}-day streak
        </div>
      </div>

      {needsProfile && (
        <Card style={{ border: `1px solid ${C.blue}30` }}>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-sm" style={{ color: C.ink2 }}>
              Finish your profile to unlock accurate calorie targets and AI plans.
            </span>
            <Btn small onClick={() => router.push("/setup")}>Complete profile</Btn>
          </div>
        </Card>
      )}

      {!needsProfile && selectedGoals.length > 0 && (
        <Card className="flex items-center gap-3 flex-wrap">
          <span className="text-xs uppercase tracking-widest" style={{ color: C.mute }}>Goals</span>
          {selectedGoals.map((goal) => (
            <Chip key={goal} label={`${goalLabel(goal)}${goal === profile?.primary_fitness_goal ? " · primary" : ""}`} color={goal === profile?.primary_fitness_goal ? C.purple : C.cyan} />
          ))}
        </Card>
      )}

      {/* Calories + macros + water */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="flex items-center gap-6">
          <ProgressRing pct={(calEaten / t.calories) * 100} color={C.orange} size={96} stroke={8}>
            <div className="text-center">
              <div className="text-lg font-black leading-none" style={{ color: C.orange }}>{calRemaining}</div>
              <div className="text-[9px] mt-0.5" style={{ color: C.mute }}>kcal left</div>
            </div>
          </ProgressRing>
          <div className="flex-1 space-y-2">
            <div className="text-sm font-semibold" style={{ color: C.ink }}>Calories</div>
            <div className="text-xs space-y-1" style={{ color: C.mute }}>
              <div className="flex justify-between"><span>Eaten</span><span style={{ color: C.ink2 }}>{calEaten} kcal</span></div>
              <div className="flex justify-between"><span>Burned</span><span style={{ color: C.green }}>{calBurned} kcal</span></div>
              <div className="flex justify-between"><span>Goal</span><span style={{ color: C.ink2 }}>{t.calories} kcal</span></div>
            </div>
          </div>
        </Card>

        <Card className="md:col-span-2 space-y-3">
          <div className="text-sm font-semibold mb-1" style={{ color: C.ink }}>Macros</div>
          <MacroBar label="Protein" val={protein} max={t.protein} color={C.blue} />
          <MacroBar label="Carbs" val={carbs} max={t.carbs} color={C.purple} />
          <MacroBar label="Fat" val={fat} max={t.fat} color={C.orange} />
          <div className="pt-2 border-t" style={{ borderColor: C.border }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets size={14} style={{ color: C.cyan }} />
                <span className="text-xs" style={{ color: C.mute }}>Water</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold" style={{ color: C.cyan }}>{waterOz} / {waterGoalOz} oz</span>
                <button onClick={() => addWater(8)} className="px-2 py-0.5 rounded-full text-xs font-semibold cursor-pointer"
                  style={{ background: C.cyan + "20", color: C.cyan }}>
                  +8oz
                </button>
              </div>
            </div>
            <div className="mt-1.5"><Bar pct={(waterMl / t.waterMl) * 100} color={C.cyan} /></div>
          </div>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Start Workout", icon: Play, color: C.blue, href: "/workout" },
          { label: "Log Food", icon: Apple, color: C.green, href: "/food" },
          { label: "AI Workout Plan", icon: Brain, color: C.purple, href: "/ai-plan" },
          { label: "Health Check-in", icon: Heart, color: C.red, href: "/health" },
        ].map((a) => (
          <Link key={a.label} href={a.href}
            className="flex items-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm transition-all hover:scale-[1.02]"
            style={{ background: a.color + "15", color: a.color, border: `1px solid ${a.color}25` }}>
            <a.icon size={16} />
            {a.label}
          </Link>
        ))}
      </div>

      {/* Today's exercises */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold" style={{ color: C.ink }}>Today&apos;s Workout</h2>
          <Btn variant="ghost" small onClick={() => router.push("/workout")}>
            Edit plan <ChevronRight size={12} />
          </Btn>
        </div>
        {logs.length === 0 ? (
          <EmptyState
            title="No exercises planned for today"
            sub="Add goals like 100 push-ups or a 1-mile walk, pull exercises from the library, or generate an AI plan."
            action={
              <div className="flex gap-2">
                <Btn small onClick={() => router.push("/workout")}><Plus size={12} /> Add exercises</Btn>
                <Btn small variant="outline" onClick={() => router.push("/ai-plan")}><Brain size={12} /> AI plan</Btn>
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {logs.map((log, i) => {
              const ex = log.exercises;
              const color = EX_COLORS[i % EX_COLORS.length];
              const isDistance = ex?.exercise_type === "distance";
              const done = isDistance ? Number(log.completed_distance ?? 0) : Number(log.completed_reps ?? 0);
              const targetMatch = /target[:=]\s*([\d.]+)/i.exec(log.notes ?? "");
              const target = targetMatch ? Number(targetMatch[1]) : (isDistance ? 1 : 100);
              const unit = isDistance ? "mi" : ex?.exercise_type === "time" ? "min" : "reps";
              const muscles = (ex?.target_muscles ?? []).slice(0, 3);
              return (
                <Card key={log.id} className="flex flex-col gap-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold" style={{ color: C.ink }}>{ex?.name ?? "Exercise"}</div>
                      <div className="flex gap-1.5 mt-1 flex-wrap">
                        {muscles.map((m) => <Chip key={m} label={m} color={color} />)}
                        {log.status === "completed" && <Chip label="Done" color={C.green} />}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xl font-black" style={{ color }}>{done}</span>
                      <span className="text-sm" style={{ color: C.mute }}> / {target} {unit}</span>
                    </div>
                  </div>
                  <Bar pct={(done / target) * 100} color={log.status === "completed" ? C.green : color} />
                  <div className="flex gap-2">
                    <Btn variant="outline" small onClick={() => router.push(`/guided?log=${log.id}`)}>
                      <Play size={11} /> Start
                    </Btn>
                    {log.status !== "completed" && (
                      <Btn variant="ghost" small onClick={() => markComplete(log)}>
                        <Check size={11} /> Complete
                      </Btn>
                    )}
                    <Btn variant="ghost" small onClick={async () => { await deleteWorkoutLog(log.id); void load(); }}>
                      Remove
                    </Btn>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
