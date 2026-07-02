"use client";

// AI Workout Plan generator — FitEngine via /api/fitengine/workout-plan.
// Generated plans are editable, then saved as a new routine, merged into the
// active routine, or set to replace it (never a silent overwrite).

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Brain, Check, Edit3, Save, Trash2 } from "lucide-react";
import { Btn, Card, Chip, Input, Notice, PageTitle, PillGroup, Select, Spinner, C } from "@/components/ui";
import { getProfile, getUser, importExercise, createCustomExercise } from "@/lib/data";
import { supabaseBrowser } from "@/lib/supabase/client";
import { GOALS, type AiPlanExercise, type AiWorkoutPlan } from "@/lib/types";
import { lbToKg } from "@/lib/calc";

export default function AiPlanPage() {
  const router = useRouter();
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("male");
  const [weightLbs, setWeightLbs] = useState("");
  const [goal, setGoal] = useState("muscle_gain");
  const [level, setLevel] = useState("intermediate");
  const [equipment, setEquipment] = useState("full_gym");
  const [days, setDays] = useState(4);
  const [injuries, setInjuries] = useState("");
  const [preferences, setPreferences] = useState("");
  const [timePerWorkout, setTimePerWorkout] = useState("");
  const [targetMuscles, setTargetMuscles] = useState("");
  const [avoid, setAvoid] = useState("");

  const [plan, setPlan] = useState<AiWorkoutPlan | null>(null);
  const [planId, setPlanId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saveMode, setSaveMode] = useState<"new" | "replace" | "merge">("new");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    getProfile().then((p) => {
      if (!p) return;
      if (p.age) setAge(String(p.age));
      if (p.gender) setGender(p.gender);
      if (p.weight_kg) setWeightLbs(String(Math.round(Number(p.weight_kg) * 2.20462)));
      if (p.primary_fitness_goal ?? p.fitness_goal) setGoal(p.primary_fitness_goal ?? p.fitness_goal ?? "muscle_gain");
      if (p.fitness_level) setLevel(p.fitness_level);
    }).catch(() => {});
  }, []);

  const generate = async () => {
    setError(null);
    if (!age || !weightLbs) {
      setError("Age and weight are required (set them here or in your profile).");
      return;
    }
    setLoading(true);
    setPlan(null);
    try {
      const res = await fetch("/api/fitengine/workout-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age: Number(age),
          gender,
          weight_kg: Math.round(lbToKg(Number(weightLbs)) * 10) / 10,
          goal,
          fitness_level: level,
          equipment,
          days_per_week: days,
          injuries: injuries || "none",
          preferences: preferences || "none",
          time_per_workout_minutes: timePerWorkout ? Number(timePerWorkout) : undefined,
          target_muscles: targetMuscles || undefined,
          exercises_to_avoid: avoid || undefined,
        }),
      });
      const json = await res.json();
      if (json.error) setError(json.error);
      else {
        setPlan(json.plan);
        setPlanId(json.planId);
      }
    } catch {
      setError("Could not generate a plan right now. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  const updateExercise = (dayIdx: number, exIdx: number, field: keyof Pick<AiPlanExercise, "name" | "sets" | "reps" | "rest" | "notes">, value: string) => {
    if (!plan) return;
    const next = structuredClone(plan);
    const ex = next.days[dayIdx].exercises[exIdx];
    if (field === "sets") {
      ex.sets = Number(value) || undefined;
    } else {
      ex[field] = value;
    }
    setPlan(next);
  };

  const removeExercise = (dayIdx: number, exIdx: number) => {
    if (!plan) return;
    const next = structuredClone(plan);
    next.days[dayIdx].exercises.splice(exIdx, 1);
    setPlan(next);
  };

  const savePlan = async () => {
    if (!plan) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const supa = supabaseBrowser();
      const user = await getUser();
      if (!user) throw new Error("Not signed in");

      let routineId: string;
      if (saveMode === "new") {
        const { data, error } = await supa.from("routines").insert({
          user_id: user.id, name: plan.name, source: "fitengine",
          description: `AI plan · ${plan.fitnessLevel ?? ""} · ${plan.daysPerWeek ?? plan.days.length} days/week`,
        }).select("id").single();
        if (error) throw error;
        routineId = data.id;
      } else {
        const { data: active } = await supa.from("routines")
          .select("id").eq("is_active", true).maybeSingle();
        if (!active) {
          const { data, error } = await supa.from("routines").insert({
            user_id: user.id, name: plan.name, source: "fitengine", is_active: true,
          }).select("id").single();
          if (error) throw error;
          routineId = data.id;
        } else {
          routineId = active.id;
          if (saveMode === "replace") {
            await supa.from("routine_exercises").delete().eq("routine_id", routineId);
          }
        }
      }

      // Match each plan exercise to ExerciseDB (best-effort), else save custom.
      let order = 0;
      for (const day of plan.days) {
        for (const ex of day.exercises) {
          let exerciseId: string | null = null;
          try {
            const res = await fetch(`/api/exercises/search?q=${encodeURIComponent(ex.name)}`);
            const json = await res.json();
            const hit = json.exercises?.[0];
            if (hit) {
              const detail = await fetch(`/api/exercises/${encodeURIComponent(hit.exerciseId)}`).then((r) => r.json());
              if (!detail.error) exerciseId = await importExercise(detail);
            }
          } catch { /* offline or no key — fall through to custom */ }
          if (!exerciseId) {
            exerciseId = await createCustomExercise({ name: ex.name, exercise_type: "reps" });
          }
          const repsNum = typeof ex.reps === "number" ? ex.reps : parseInt(String(ex.reps ?? ""), 10) || null;
          const restNum = typeof ex.rest === "number" ? ex.rest : parseInt(String(ex.rest ?? ""), 10) || 60;
          await supa.from("routine_exercises").insert({
            routine_id: routineId,
            exercise_id: exerciseId,
            user_id: user.id,
            order_index: order++,
            target_sets: ex.sets ?? null,
            reps_per_set: repsNum,
            target_reps: ex.sets && repsNum ? ex.sets * repsNum : repsNum,
            rest_seconds: restNum,
            notes: [day.day, day.focus, ex.notes].filter(Boolean).join(" · ") || null,
          });
        }
      }

      if (planId) {
        await supa.from("ai_workout_plans").update({ saved_as_routine_id: routineId }).eq("id", planId);
      }
      setSavedMsg(saveMode === "new" ? "Saved as a new routine." : saveMode === "replace" ? "Replaced your active routine." : "Merged into your active routine.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the routine.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageTitle>AI Workout Planner</PageTitle>

      <Card className="space-y-5">
        <div className="flex items-center gap-2 mb-1">
          <Brain size={16} style={{ color: C.purple }} />
          <span className="font-bold" style={{ color: C.ink }}>Generate Your Plan</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Input label="Age" type="number" value={age} onChange={(e) => setAge(e.target.value)} />
          <Select label="Gender" value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </Select>
          <Input label="Weight (lbs)" type="number" value={weightLbs} onChange={(e) => setWeightLbs(e.target.value)} />
        </div>

        <div>
          <label className="text-xs uppercase tracking-widest block mb-2" style={{ color: C.mute }}>Goal</label>
          <PillGroup color={C.purple} options={GOALS.map((g) => ({ label: g.label, value: g.value }))}
            value={goal} onChange={setGoal} />
        </div>

        <div>
          <label className="text-xs uppercase tracking-widest block mb-2" style={{ color: C.mute }}>Fitness Level</label>
          <PillGroup options={[
            { label: "Beginner", value: "beginner" },
            { label: "Intermediate", value: "intermediate" },
            { label: "Advanced", value: "advanced" },
          ]} value={level} onChange={setLevel} />
        </div>

        <div>
          <label className="text-xs uppercase tracking-widest block mb-2" style={{ color: C.mute }}>
            Days Per Week: <span style={{ color: C.cyan }}>{days}</span>
          </label>
          <input type="range" min={2} max={6} value={days} onChange={(e) => setDays(+e.target.value)} className="w-full" />
        </div>

        <div>
          <label className="text-xs uppercase tracking-widest block mb-2" style={{ color: C.mute }}>Equipment</label>
          <PillGroup color={C.cyan} options={[
            { label: "Full Gym", value: "full_gym" },
            { label: "Dumbbells", value: "dumbbells" },
            { label: "Bodyweight", value: "bodyweight" },
            { label: "Resistance Bands", value: "resistance_bands" },
          ]} value={equipment} onChange={setEquipment} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input label="Injuries / limitations" value={injuries} onChange={(e) => setInjuries(e.target.value)}
            placeholder="e.g. lower back issues" />
          <Input label="Preferences" value={preferences} onChange={(e) => setPreferences(e.target.value)}
            placeholder="e.g. prefer compound lifts" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Input label="Minutes per workout" type="number" value={timePerWorkout}
            onChange={(e) => setTimePerWorkout(e.target.value)} placeholder="60" />
          <Input label="Target muscles" value={targetMuscles}
            onChange={(e) => setTargetMuscles(e.target.value)} placeholder="optional" />
          <Input label="Exercises to avoid" value={avoid}
            onChange={(e) => setAvoid(e.target.value)} placeholder="optional" />
        </div>

        {error && <Notice tone="warn">{error}</Notice>}

        <button onClick={generate} disabled={loading}
          className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all hover:scale-[1.01] cursor-pointer disabled:opacity-60"
          style={{ background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`, color: "#fff" }}>
          <Brain size={16} />
          {loading ? "Generating your plan (can take up to a minute)..." : "Generate AI Plan"}
        </button>
      </Card>

      {loading && <Spinner label="FitEngine is building your plan..." />}

      {plan && (
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="font-bold" style={{ color: C.ink }}>{plan.name}</div>
            <div className="flex gap-2">
              <Btn small variant="outline" onClick={() => setEditing(!editing)}>
                <Edit3 size={11} /> {editing ? "Done editing" : "Edit"}
              </Btn>
            </div>
          </div>

          {plan.days.map((day, di) => (
            <Card key={di}>
              <div className="flex items-center gap-2 mb-3">
                {day.focus && <Chip label={day.focus} color={C.purple} />}
                <span className="font-semibold text-sm" style={{ color: C.ink }}>{day.day}</span>
              </div>
              <div className="space-y-1.5">
                {day.exercises.map((ex, ei) => (
                  <div key={ei} className="flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full shrink-0" style={{ background: C.purple }} />
                    {editing ? (
                      <div className="flex gap-2 flex-1 items-center flex-wrap">
                        <input value={ex.name} onChange={(e) => updateExercise(di, ei, "name", e.target.value)}
                          className="flex-1 min-w-32 px-2 py-1 rounded text-sm outline-none"
                          style={{ background: C.card2, border: `1px solid ${C.border}`, color: C.ink }} />
                        <input value={ex.sets ?? ""} onChange={(e) => updateExercise(di, ei, "sets", e.target.value)}
                          placeholder="sets" className="w-14 px-2 py-1 rounded text-sm outline-none"
                          style={{ background: C.card2, border: `1px solid ${C.border}`, color: C.ink }} />
                        <input value={String(ex.reps ?? "")} onChange={(e) => updateExercise(di, ei, "reps", e.target.value)}
                          placeholder="reps" className="w-16 px-2 py-1 rounded text-sm outline-none"
                          style={{ background: C.card2, border: `1px solid ${C.border}`, color: C.ink }} />
                        <button onClick={() => removeExercise(di, ei)} className="cursor-pointer">
                          <Trash2 size={13} style={{ color: C.red }} />
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm" style={{ color: C.ink2 }}>
                        {ex.name}
                        {ex.sets ? ` ${ex.sets}×${ex.reps ?? "?"}` : ex.reps ? ` — ${ex.reps}` : ""}
                        {ex.rest ? ` · rest ${ex.rest}s` : ""}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          ))}

          <Card className="space-y-3">
            <div className="text-sm font-semibold" style={{ color: C.ink }}>Save this plan</div>
            <PillGroup color={C.green} options={[
              { label: "Save as new routine", value: "new" },
              { label: "Replace active routine", value: "replace" },
              { label: "Merge with active", value: "merge" },
            ]} value={saveMode} onChange={setSaveMode} />
            {savedMsg ? (
              <div className="flex items-center gap-2 text-sm" style={{ color: C.green }}>
                <Check size={14} /> {savedMsg}
                <Btn small variant="ghost" onClick={() => router.push("/workout")}>View routines</Btn>
              </div>
            ) : (
              <Btn onClick={savePlan} disabled={saving}>
                <Save size={13} /> {saving ? "Matching exercises & saving..." : "Save"}
              </Btn>
            )}
            <p className="text-xs" style={{ color: C.mute }}>
              Exercises are matched to the ExerciseDB library where possible (images, videos, instructions included);
              unmatched ones are saved as custom exercises.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
