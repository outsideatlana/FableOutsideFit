"use client";

// Guided workout: manual rep counter with sets + rest timer for rep work,
// manual distance/time entry for walking. No fake GPS, no fake camera reps.

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronRight, Minus, Plus, RotateCcw, Shield } from "lucide-react";
import { Btn, Card, Chip, Bar, Input, PageTitle, Spinner, EmptyState, Notice, C } from "@/components/ui";
import { getProfile, getWorkoutLogs, logSet, updateWorkoutLog, type WorkoutLogRow } from "@/lib/data";
import { caloriesBurned, estimateRepDuration, fmtTime, pace } from "@/lib/calc";

function GuidedInner() {
  const router = useRouter();
  const params = useSearchParams();
  const logId = params.get("log");

  const [logs, setLogs] = useState<WorkoutLogRow[]>([]);
  const [log, setLog] = useState<WorkoutLogRow | null>(null);
  const [weightKg, setWeightKg] = useState(75);
  const [muscleGender, setMuscleGender] = useState("male");
  const [loading, setLoading] = useState(true);

  // rep counting state
  const [reps, setReps] = useState(0);
  const [setsDone, setSetsDone] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [rest, setRest] = useState<number | null>(null);
  const [startedAt] = useState(() => Date.now());

  // walking state
  const [distance, setDistance] = useState("");
  const [minutes, setMinutes] = useState("");

  const totalSets = 4;
  const targetMatch = /target[:=]\s*([\d.]+)/i.exec(log?.notes ?? "");
  const targetTotal = targetMatch ? Number(targetMatch[1]) : 100;
  const repsPerSet = Math.max(1, Math.ceil(targetTotal / totalSets));

  useEffect(() => {
    void (async () => {
      const [all, profile] = await Promise.all([getWorkoutLogs(), getProfile()]);
      setLogs(all);
      if (profile?.weight_kg) setWeightKg(Number(profile.weight_kg));
      if (profile?.muscle_model_gender) setMuscleGender(profile.muscle_model_gender);
      const current = all.find((l) => l.id === logId) ?? all.find((l) => l.status !== "completed") ?? null;
      setLog(current);
      if (current) {
        setReps(0);
        setSetsDone(Number(current.completed_sets ?? 0));
      }
      setLoading(false);
    })();
  }, [logId]);

  // rest countdown
  useEffect(() => {
    if (rest === null || rest <= 0) return;
    const t = setTimeout(() => setRest((r) => (r !== null && r > 1 ? r - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  const addReps = (n: number) => {
    setReps((r) => Math.max(0, r + n));
    if (n > 0) setHistory((h) => [...h, n]);
  };

  const undo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setReps((r) => Math.max(0, r - last));
      return h.slice(0, -1);
    });
  };

  const completeSet = async () => {
    if (!log || reps === 0) return;
    const newSets = setsDone + 1;
    const newTotalReps = Number(log.completed_reps ?? 0) + reps;
    await logSet({ workout_log_id: log.id, set_number: newSets, reps, rest_seconds: 60 });
    await updateWorkoutLog(log.id, {
      completed_reps: newTotalReps,
      completed_sets: newSets,
      status: newTotalReps >= targetTotal ? "completed" : "incomplete",
    });
    setLog({ ...log, completed_reps: newTotalReps, completed_sets: newSets });
    setSetsDone(newSets);
    setReps(0);
    setHistory([]);
    setRest(60);
  };

  const completeExercise = async () => {
    if (!log) return;
    const duration = Math.round((Date.now() - startedAt) / 1000);
    const cals = Math.round(caloriesBurned(log.exercises?.exercise_type ?? "reps",
      Math.max(duration, estimateRepDuration(Number(log.completed_reps ?? 0))), weightKg));
    await updateWorkoutLog(log.id, {
      status: "completed",
      completed_duration_seconds: duration,
      calories_burned_estimate: cals,
    });
    const next = logs.find((l) => l.id !== log.id && l.status !== "completed");
    if (next) router.push(`/guided?log=${next.id}`);
    else router.push("/dashboard");
  };

  const completeWalk = async () => {
    if (!log) return;
    const mi = Number(distance);
    const mins = Number(minutes);
    if (!mi || !mins) return;
    const seconds = mins * 60;
    const cals = Math.round(caloriesBurned("distance", seconds, weightKg));
    await updateWorkoutLog(log.id, {
      status: "completed",
      completed_distance: mi,
      completed_duration_seconds: seconds,
      calories_burned_estimate: cals,
    });
    router.push("/dashboard");
  };

  if (loading) return <Spinner label="Loading exercise..." />;
  if (!log) {
    return (
      <div className="max-w-lg mx-auto">
        <EmptyState title="No exercise in progress"
          sub="Pick an exercise from your workout plan to start a guided session."
          action={<Btn onClick={() => router.push("/workout")}>Go to Workout</Btn>} />
      </div>
    );
  }

  const ex = log.exercises;
  const isDistance = ex?.exercise_type === "distance";
  const targetList = (ex?.target_muscles ?? []) as string[];
  const secondaryList = (ex?.secondary_muscles ?? []) as string[];
  const muscleImg = targetList.length > 0
    ? `/api/muscle-visualizer/workout?targetMuscles=${encodeURIComponent(targetList.join(","))}` +
      `&secondaryMuscles=${encodeURIComponent(secondaryList.join(","))}` +
      `&targetMusclesColor=%23E74C3C&secondaryMusclesColor=%23F39C12&gender=${muscleGender}&size=small&format=png`
    : null;

  if (isDistance) {
    const mi = Number(distance) || 0;
    const mins = Number(minutes) || 0;
    const paceInfo = mi > 0 && mins > 0 ? pace(mi, mins * 60, "mi") : null;
    const cals = mins > 0 ? Math.round(caloriesBurned("distance", mins * 60, weightKg)) : 0;
    return (
      <div className="max-w-lg mx-auto space-y-5">
        <Card className="text-center space-y-1">
          <div className="text-xs uppercase tracking-widest" style={{ color: C.mute }}>Walking / Distance</div>
          <PageTitle>{ex?.name}</PageTitle>
        </Card>
        <Notice>
          Distance is entered manually — GPS tracking isn&apos;t available in this version, so nothing is faked.
        </Notice>
        <Card className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Distance (mi)" type="number" step="0.1" value={distance}
              onChange={(e) => setDistance(e.target.value)} placeholder="1.0" />
            <Input label="Time (minutes)" type="number" value={minutes}
              onChange={(e) => setMinutes(e.target.value)} placeholder="20" />
          </div>
          {paceInfo && (
            <div className="grid grid-cols-2 gap-3 text-center pt-2 border-t" style={{ borderColor: C.border }}>
              <div>
                <div className="text-lg font-black" style={{ color: C.cyan }}>{fmtTime(paceInfo.paceSecondsPerUnit)} /mi</div>
                <div className="text-xs" style={{ color: C.mute }}>pace</div>
              </div>
              <div>
                <div className="text-lg font-black" style={{ color: C.orange }}>~{cals} kcal</div>
                <div className="text-xs" style={{ color: C.mute }}>estimated burn</div>
              </div>
            </div>
          )}
          <Btn variant="gradient" className="w-full" onClick={completeWalk} disabled={!distance || !minutes}>
            <Check size={14} /> Mark Complete
          </Btn>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <Card className="text-center space-y-1">
        <div className="text-xs uppercase tracking-widest" style={{ color: C.mute }}>
          Set {Math.min(setsDone + 1, totalSets)} of {totalSets}
        </div>
        <PageTitle>{ex?.name}</PageTitle>
        <div className="flex justify-center gap-2 mt-1 flex-wrap">
          {targetList.slice(0, 3).map((m) => <Chip key={m} label={m} color={C.blue} />)}
          {secondaryList.slice(0, 2).map((m) => <Chip key={m} label={m} color={C.cyan} />)}
        </div>
      </Card>

      {/* Big rep counter */}
      <Card className="text-center py-8">
        <div className="text-xs uppercase tracking-widest mb-4" style={{ color: C.mute }}>Reps</div>
        <div className="text-8xl font-black leading-none mb-6"
          style={{ color: C.blue, fontVariantNumeric: "tabular-nums" }}>
          {reps}
        </div>
        <div className="text-sm mb-6" style={{ color: C.mute }}>
          Target: ~{repsPerSet} reps this set · {Number(log.completed_reps ?? 0)} / {targetTotal} total
        </div>
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => addReps(-1)} aria-label="Minus one rep"
            className="w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110 cursor-pointer"
            style={{ background: C.red + "20", color: C.red }}>
            <Minus size={20} />
          </button>
          <button onClick={() => addReps(1)} aria-label="Plus one rep"
            className="w-20 h-20 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
            style={{ background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})`, color: "#fff", boxShadow: `0 0 30px ${C.blue}50` }}>
            <Plus size={32} />
          </button>
          <button onClick={undo} aria-label="Undo"
            className="w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110 cursor-pointer"
            style={{ background: "rgba(255,255,255,0.06)", color: C.mute }}>
            <RotateCcw size={16} />
          </button>
        </div>
        <div className="flex justify-center gap-2 mt-4">
          <button onClick={() => addReps(5)} className="px-4 py-1.5 rounded-full text-sm font-semibold cursor-pointer"
            style={{ background: C.blue + "15", color: C.blue }}>+5</button>
          <button onClick={() => addReps(10)} className="px-4 py-1.5 rounded-full text-sm font-semibold cursor-pointer"
            style={{ background: C.blue + "15", color: C.blue }}>+10</button>
        </div>
      </Card>

      {/* Set tracker */}
      <Card className="space-y-2">
        <div className="flex justify-between text-xs">
          <span style={{ color: C.mute }}>Sets completed</span>
          <span style={{ color: C.green }}>{setsDone} / {totalSets}</span>
        </div>
        <Bar pct={(setsDone / totalSets) * 100} color={C.green} h={8} />
      </Card>

      {/* Rest timer */}
      {rest !== null && (
        <Card className="text-center py-4" style={{ border: `1px solid ${C.amber}30`, background: C.amber + "08" }}>
          <div className="text-xs uppercase tracking-widest mb-1" style={{ color: C.amber }}>Rest Timer</div>
          <div className="text-5xl font-black" style={{ color: C.amber }}>{rest}s</div>
          <button onClick={() => setRest(null)} className="mt-3 text-xs cursor-pointer" style={{ color: C.mute }}>
            Skip rest
          </button>
        </Card>
      )}

      {/* Media + muscle visual */}
      {(ex?.image_url || muscleImg) && (
        <div className="grid grid-cols-2 gap-3">
          {ex?.image_url && (
            <Card className="p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ex.image_url} alt={ex.name} className="rounded-lg w-full object-cover" />
            </Card>
          )}
          {muscleImg && (
            <Card className="p-2 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={muscleImg} alt="Muscle activation" className="rounded-lg max-h-48"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            </Card>
          )}
        </div>
      )}

      {/* Video on detail pages / guided mode per media rules */}
      {ex?.video_url && (
        <Card className="p-2">
          <video src={ex.video_url} controls muted playsInline className="rounded-lg w-full" />
        </Card>
      )}

      {/* Form tip */}
      {(ex?.exercise_tips?.length ?? 0) > 0 && (
        <Card style={{ border: `1px solid ${C.cyan}20`, background: C.cyan + "06" }}>
          <div className="flex gap-2">
            <Shield size={14} style={{ color: C.cyan, flexShrink: 0, marginTop: 2 }} />
            <div>
              <div className="text-xs font-semibold mb-0.5" style={{ color: C.cyan }}>Form Tip</div>
              <div className="text-xs" style={{ color: C.mute }}>{ex!.exercise_tips[0]}</div>
            </div>
          </div>
        </Card>
      )}

      <div className="flex gap-3">
        <Btn variant="primary" className="flex-1" onClick={completeSet} disabled={reps === 0}>
          <Check size={14} /> Complete Set
        </Btn>
        <Btn variant="outline" className="flex-1" onClick={completeExercise}>
          <ChevronRight size={14} /> Finish Exercise
        </Btn>
      </div>

      <p className="text-xs text-center" style={{ color: C.mute }}>
        Stop if you feel sharp pain, dizziness, or chest pain.
      </p>
    </div>
  );
}

export default function GuidedPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <GuidedInner />
    </Suspense>
  );
}
