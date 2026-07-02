"use client";

// Workout planner: manage today's exercise goals, quick-add classics,
// create custom exercises, and apply saved routines to today.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, Play, Plus, Trash2 } from "lucide-react";
import { Btn, Card, Chip, EmptyState, Input, PageTitle, PillGroup, SectionTitle, Spinner, C, Bar } from "@/components/ui";
import {
  addWorkoutLog, createCustomExercise, deleteWorkoutLog, getRoutines,
  getWorkoutLogs, updateWorkoutLog, type WorkoutLogRow,
} from "@/lib/data";
import { supabaseBrowser } from "@/lib/supabase/client";
import { getUser } from "@/lib/data";

const QUICK_GOALS = [
  { name: "Push-ups", target: 100, type: "reps", muscles: ["chest", "triceps"] },
  { name: "Sit-ups", target: 100, type: "reps", muscles: ["abs"] },
  { name: "Pull-ups", target: 20, type: "reps", muscles: ["lats", "biceps"] },
  { name: "Squats", target: 50, type: "reps", muscles: ["quads", "glutes"] },
  { name: "Walking", target: 1, type: "distance", muscles: ["cardiovascular system"] },
];

export default function WorkoutPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<WorkoutLogRow[]>([]);
  const [routines, setRoutines] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // custom exercise form
  const [showCustom, setShowCustom] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customType, setCustomType] = useState<"reps" | "distance" | "time">("reps");
  const [customTarget, setCustomTarget] = useState("50");

  const load = useCallback(async () => {
    const [w, r] = await Promise.all([getWorkoutLogs(), getRoutines()]);
    setLogs(w);
    setRoutines(r as Record<string, unknown>[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  /** Find-or-create a user exercise by name, then add today's goal. */
  const quickAdd = async (g: typeof QUICK_GOALS[number]) => {
    setBusy(true);
    try {
      const supa = supabaseBrowser();
      const user = await getUser();
      const { data: existing } = await supa
        .from("exercises").select("id")
        .eq("user_id", user!.id).eq("name", g.name).eq("source", "custom")
        .maybeSingle();
      const exerciseId = existing?.id ?? await createCustomExercise({
        name: g.name, exercise_type: g.type, target_muscles: g.muscles,
      });
      await addWorkoutLog({ exercise_id: exerciseId, notes: `target: ${g.target}` });
      void load();
    } finally {
      setBusy(false);
    }
  };

  const addCustom = async () => {
    if (!customName.trim()) return;
    setBusy(true);
    try {
      const id = await createCustomExercise({ name: customName.trim(), exercise_type: customType });
      await addWorkoutLog({ exercise_id: id, notes: `target: ${Number(customTarget) || 50}` });
      setShowCustom(false);
      setCustomName("");
      void load();
    } finally {
      setBusy(false);
    }
  };

  /** Copy a routine's exercises into today's plan. */
  const applyRoutine = async (routine: Record<string, unknown>) => {
    setBusy(true);
    try {
      const items = (routine.routine_exercises as Record<string, unknown>[] | null) ?? [];
      for (const item of [...items].sort((a, b) => Number(a.order_index) - Number(b.order_index))) {
        const target = item.target_reps ?? item.target_distance ?? item.target_duration ?? 0;
        await addWorkoutLog({
          exercise_id: String(item.exercise_id),
          notes: target ? `target: ${target}` : undefined,
        });
      }
      void load();
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading workout plan..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <PageTitle>Workout</PageTitle>
        <div className="flex gap-2">
          <Link href="/library">
            <Btn small variant="outline"><BookOpen size={12} /> Exercise Library</Btn>
          </Link>
          <Btn small onClick={() => setShowCustom(!showCustom)}><Plus size={12} /> Custom exercise</Btn>
        </div>
      </div>

      {/* Quick goals */}
      <Card className="space-y-3">
        <div className="text-sm font-semibold" style={{ color: C.ink }}>Quick daily goals</div>
        <div className="flex gap-2 flex-wrap">
          {QUICK_GOALS.map((g) => (
            <button key={g.name} onClick={() => quickAdd(g)} disabled={busy}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all disabled:opacity-50"
              style={{ background: C.blue + "15", color: C.blue, border: `1px solid ${C.blue}30` }}>
              + {g.name} {g.type === "distance" ? `${g.target} mi` : `×${g.target}`}
            </button>
          ))}
        </div>
      </Card>

      {/* Custom exercise form */}
      {showCustom && (
        <Card className="space-y-3">
          <div className="text-sm font-semibold" style={{ color: C.ink }}>New custom exercise</div>
          <Input label="Name" value={customName} onChange={(e) => setCustomName(e.target.value)}
            placeholder="e.g. Kettlebell swings" />
          <div className="flex items-end gap-3 flex-wrap">
            <PillGroup
              options={[
                { label: "Reps", value: "reps" },
                { label: "Distance", value: "distance" },
                { label: "Time", value: "time" },
              ]}
              value={customType} onChange={setCustomType}
            />
            <div className="w-32">
              <Input label={customType === "distance" ? "Target (mi)" : customType === "time" ? "Target (min)" : "Target reps"}
                type="number" value={customTarget} onChange={(e) => setCustomTarget(e.target.value)} />
            </div>
            <Btn small onClick={addCustom} disabled={busy || !customName.trim()}>Add to today</Btn>
          </div>
        </Card>
      )}

      {/* Today's plan */}
      <div>
        <SectionTitle>Today&apos;s plan</SectionTitle>
        {logs.length === 0 ? (
          <EmptyState title="Nothing planned yet"
            sub="Use the quick goals above, browse the library, or apply a saved routine." />
        ) : (
          <div className="space-y-3">
            {logs.map((log) => {
              const ex = log.exercises;
              const isDistance = ex?.exercise_type === "distance";
              const done = isDistance ? Number(log.completed_distance ?? 0) : Number(log.completed_reps ?? 0);
              const targetMatch = /target[:=]\s*([\d.]+)/i.exec(log.notes ?? "");
              const target = targetMatch ? Number(targetMatch[1]) : (isDistance ? 1 : 100);
              const unit = isDistance ? "mi" : ex?.exercise_type === "time" ? "min" : "reps";
              return (
                <Card key={log.id} className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold" style={{ color: C.ink }}>{ex?.name}</span>
                      {log.status === "completed" && <Chip label="Done" color={C.green} />}
                      {log.status === "skipped" && <Chip label="Skipped" color={C.mute} />}
                    </div>
                    <div className="mt-2"><Bar pct={(done / target) * 100} color={log.status === "completed" ? C.green : C.blue} /></div>
                    <div className="text-xs mt-1" style={{ color: C.mute }}>{done} / {target} {unit}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Btn small variant="outline" onClick={() => router.push(`/guided?log=${log.id}`)}>
                      <Play size={11} /> Start
                    </Btn>
                    {log.status !== "completed" && (
                      <Btn small variant="ghost" onClick={async () => {
                        await updateWorkoutLog(log.id, { status: "completed" });
                        void load();
                      }}>
                        <Check size={11} />
                      </Btn>
                    )}
                    <Btn small variant="ghost" onClick={async () => { await deleteWorkoutLog(log.id); void load(); }}>
                      <Trash2 size={11} />
                    </Btn>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Routines */}
      <div>
        <SectionTitle>Saved routines</SectionTitle>
        {routines.length === 0 ? (
          <EmptyState title="No routines yet"
            sub="Generate an AI plan and save it as a routine, or build one from the exercise library." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {routines.map((r) => (
              <Card key={String(r.id)} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold" style={{ color: C.ink }}>{String(r.name)}</div>
                  <Chip label={String(r.source)} color={r.source === "fitengine" ? C.purple : C.blue} />
                </div>
                {typeof r.description === "string" && r.description && (
                  <div className="text-xs" style={{ color: C.mute }}>{r.description}</div>
                )}
                <div className="text-xs" style={{ color: C.mute }}>
                  {((r.routine_exercises as unknown[]) ?? []).length} exercises
                </div>
                <Btn small variant="outline" onClick={() => applyRoutine(r)} disabled={busy}>
                  <Plus size={11} /> Add to today
                </Btn>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
