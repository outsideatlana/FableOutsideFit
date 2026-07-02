// FitEngine API — AI-generated workout plans.

import { rapidFetch } from "./rapid";
import type { AiWorkoutPlan, AiPlanDay, AiPlanExercise } from "@/lib/types";

const HOST = "fitengine-api-ai-powered-fitness-nutrition-intelligence.p.rapidapi.com";
const SERVICE = "fitengine";

export interface FitEngineRequest {
  age: number;
  gender: string;
  weight_kg: number;
  height_cm?: number;
  goal: string;
  fitness_level: string;
  equipment: string;
  days_per_week: number;
  injuries?: string;
  preferences?: string;
  time_per_workout_minutes?: number;
  target_muscles?: string;
  exercises_to_avoid?: string;
}

/**
 * Generate a workout plan. FitEngine's response shape can vary, so we
 * defensively normalize whatever comes back into AiWorkoutPlan.
 */
export async function generateWorkoutPlan(req: FitEngineRequest): Promise<AiWorkoutPlan> {
  const body: Record<string, unknown> = {
    age: req.age,
    gender: req.gender,
    weight_kg: req.weight_kg,
    goal: req.goal,
    fitness_level: req.fitness_level,
    equipment: req.equipment,
    days_per_week: req.days_per_week,
    injuries: req.injuries || "none",
    preferences: req.preferences || "none",
  };
  if (req.height_cm) body.height_cm = req.height_cm;
  if (req.time_per_workout_minutes) body.time_per_workout_minutes = req.time_per_workout_minutes;
  if (req.target_muscles) body.target_muscles = req.target_muscles;
  if (req.exercises_to_avoid) body.exercises_to_avoid = req.exercises_to_avoid;

  const raw = await rapidFetch<unknown>({
    service: SERVICE,
    host: HOST,
    path: "/workout-plan",
    method: "POST",
    body,
    timeoutMs: 60000, // AI generation can be slow
  });

  return normalizePlan(raw, req);
}

function normalizePlan(raw: unknown, req: FitEngineRequest): AiWorkoutPlan {
  const root = (raw ?? {}) as Record<string, unknown>;
  const container = (root.workout_plan ?? root.plan ?? root.data ?? root) as Record<string, unknown> | unknown[];

  let rawDays: unknown[] = [];
  if (Array.isArray(container)) {
    rawDays = container;
  } else {
    const c = container as Record<string, unknown>;
    if (Array.isArray(c.days)) rawDays = c.days;
    else if (Array.isArray(c.schedule)) rawDays = c.schedule;
    else if (Array.isArray(c.workouts)) rawDays = c.workouts;
    else {
      // object keyed by day name: { "Day 1": {...}, ... }
      rawDays = Object.entries(c)
        .filter(([, v]) => typeof v === "object" && v !== null)
        .map(([k, v]) => ({ day: k, ...(v as object) }));
    }
  }

  const days: AiPlanDay[] = rawDays.map((d, i) => {
    const day = (d ?? {}) as Record<string, unknown>;
    const rawExercises = (day.exercises ?? day.workout ?? day.movements ?? []) as unknown[];
    const exercises: AiPlanExercise[] = (Array.isArray(rawExercises) ? rawExercises : []).map((e) => {
      if (typeof e === "string") return { name: e };
      const ex = (e ?? {}) as Record<string, unknown>;
      return {
        name: String(ex.name ?? ex.exercise ?? ex.exercise_name ?? "Exercise"),
        sets: numOrUndef(ex.sets),
        reps: (ex.reps ?? ex.rep_range ?? ex.repetitions) as string | number | undefined,
        rest: (ex.rest ?? ex.rest_seconds ?? ex.rest_time) as string | number | undefined,
        notes: typeof ex.notes === "string" ? ex.notes : undefined,
      };
    });
    return {
      day: String(day.day ?? day.name ?? day.title ?? `Day ${i + 1}`),
      focus: typeof (day.focus ?? day.muscle_group ?? day.split) === "string"
        ? String(day.focus ?? day.muscle_group ?? day.split)
        : undefined,
      exercises,
    };
  }).filter((d) => d.exercises.length > 0 || rawDays.length <= 1);

  return {
    name: `${labelForGoal(req.goal)} · ${req.days_per_week} days/week`,
    goal: req.goal,
    fitnessLevel: req.fitness_level,
    daysPerWeek: req.days_per_week,
    days,
    notes: Array.isArray(root.notes) ? (root.notes as string[]) : undefined,
    raw,
  };
}

function numOrUndef(v: unknown): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function labelForGoal(goal: string) {
  const labels: Record<string, string> = {
    muscle_gain: "Muscle Gain",
    fat_loss: "Fat Loss",
    strength: "Strength",
    endurance: "Endurance",
    general_fitness: "General Fitness",
    mobility: "Mobility",
    beginner_fitness: "Beginner Fitness",
  };
  return labels[goal] ?? "Workout";
}
