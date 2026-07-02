"use client";

// Client-side data layer: typed Supabase queries shared across pages.
// All tables are RLS-protected, so every query is implicitly scoped to the
// signed-in user; user_id is still set explicitly on inserts.

import { supabaseBrowser } from "@/lib/supabase/client";
import { todayStr, lastNDays, addDays } from "@/lib/dates";
import type { Exercise } from "@/lib/types";

export interface ProfileRow {
  id: string;
  email: string | null;
  display_name: string | null;
  age: number | null;
  gender: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  activity_level: string | null;
  fitness_goal: string | null;
  fitness_goals: string[] | null;
  primary_fitness_goal: string | null;
  fitness_level: string | null;
  preferred_units: string | null;
  muscle_model_gender: string | null;
}

export interface ExerciseRow {
  id: string;
  user_id: string;
  source: string;
  exercise_db_id: string | null;
  name: string;
  exercise_type: string;
  target_muscles: string[];
  secondary_muscles: string[];
  body_parts: string[];
  equipments: string[];
  image_url: string | null;
  image_urls: Record<string, string> | null;
  video_url: string | null;
  overview: string | null;
  instructions: string[];
  exercise_tips: string[];
}

export interface WorkoutLogRow {
  id: string;
  user_id: string;
  daily_goal_id: string | null;
  exercise_id: string;
  date: string;
  completed_reps: number | null;
  completed_sets: number | null;
  completed_distance: number | null;
  completed_duration_seconds: number | null;
  calories_burned_estimate: number | null;
  status: "incomplete" | "completed" | "skipped";
  notes: string | null;
  exercises?: ExerciseRow;
}

export interface RoutineExerciseRow {
  id: string;
  routine_id: string;
  exercise_id: string;
  order_index: number;
  target_reps: number | null;
  target_sets: number | null;
  reps_per_set: number | null;
  target_distance: number | null;
  target_duration: number | null;
  rest_seconds: number | null;
  notes: string | null;
  exercises?: ExerciseRow;
}

export interface RecentWorkoutRow {
  date: string;
  status: string;
  completed_reps: number | string | null;
  completed_sets: number | string | null;
  completed_distance: number | string | null;
  completed_duration_seconds: number | string | null;
  calories_burned_estimate: number | string | null;
  exercises: { name?: string; target_muscles?: string[] } | null;
}

export interface RecentMealRow {
  date: string;
  calories: number | string | null;
  protein_g: number | string | null;
  carbs_g: number | string | null;
  fat_g: number | string | null;
}

export interface RecentHealthRow {
  date: string;
  weight_kg: number | string | null;
  water_ml: number | string | null;
  sleep_hours: number | string | null;
  steps: number | string | null;
  resting_heart_rate: number | string | null;
}

export interface BodyMeasurementRow {
  id: string;
  user_id: string;
  date: string;
  unit_system: "metric" | "imperial";
  height_cm: number | null;
  weight_kg: number | null;
  neck_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  chest_cm: number | null;
  shoulders_cm: number | null;
  left_bicep_cm: number | null;
  right_bicep_cm: number | null;
  left_forearm_cm: number | null;
  right_forearm_cm: number | null;
  abdomen_cm: number | null;
  left_thigh_cm: number | null;
  right_thigh_cm: number | null;
  left_calf_cm: number | null;
  right_calf_cm: number | null;
  wrist_cm: number | null;
  ankle_cm: number | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface BodyFatResultRow {
  id: string;
  user_id: string;
  body_measurement_id: string | null;
  date: string;
  formula: string;
  body_fat_pct: number | null;
  input_data: Record<string, unknown>;
  result_data: Record<string, unknown>;
  is_public: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PublicProfileRow {
  id: string;
  user_id: string;
  slug: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  is_public: boolean;
  show_goals: boolean;
  show_streak: boolean;
  show_total_workouts: boolean;
  show_total_reps: boolean;
  show_distance: boolean;
  show_strength_results: boolean;
  show_body_fat_result: boolean;
  show_achievements: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface StrengthResultRow {
  id: string;
  user_id: string;
  result_type: "one_rep_max" | "strength_score" | "heart_rate_zones" | "pace";
  exercise_name: string | null;
  input_data: Record<string, unknown>;
  result_data: Record<string, unknown>;
  is_public: boolean;
  created_at: string;
  updated_at?: string;
}

export async function getUser() {
  const { data } = await supabaseBrowser().auth.getUser();
  return data.user;
}

export async function getProfile(): Promise<ProfileRow | null> {
  const user = await getUser();
  if (!user) return null;
  const { data } = await supabaseBrowser().from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data as ProfileRow | null;
}

export async function updateProfile(patch: Partial<ProfileRow>) {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { error } = await supabaseBrowser().from("profiles").update(patch).eq("id", user.id);
  if (error) throw error;
}

/**
 * Save an ExerciseDB exercise into the user's exercises table (idempotent by
 * exercise_db_id) so routines/logs can reference it. Returns the local row id.
 */
export async function importExercise(ex: Exercise, exerciseType = "reps"): Promise<string> {
  const supa = supabaseBrowser();
  const user = await getUser();
  if (!user) throw new Error("Not signed in");

  const { data: existing } = await supa
    .from("exercises")
    .select("id")
    .eq("user_id", user.id)
    .eq("exercise_db_id", ex.exerciseId)
    .maybeSingle();
  if (existing) return existing.id;

  const { data, error } = await supa
    .from("exercises")
    .insert({
      user_id: user.id,
      source: "exercisedb",
      exercise_db_id: ex.exerciseId,
      name: ex.name,
      exercise_type: exerciseType,
      target_muscles: ex.targetMuscles,
      secondary_muscles: ex.secondaryMuscles,
      body_parts: ex.bodyParts,
      equipments: ex.equipments,
      image_url: ex.imageUrl ?? null,
      image_urls: ex.imageUrls ?? null,
      video_url: ex.videoUrl ?? null,
      overview: ex.overview ?? null,
      instructions: ex.instructions ?? [],
      exercise_tips: ex.exerciseTips ?? [],
      variations: ex.variations ?? [],
      related_exercise_ids: ex.relatedExerciseIds ?? [],
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function createCustomExercise(input: {
  name: string;
  exercise_type: string;
  target_muscles?: string[];
  secondary_muscles?: string[];
  equipments?: string[];
}): Promise<string> {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { data, error } = await supabaseBrowser()
    .from("exercises")
    .insert({
      user_id: user.id,
      source: "custom",
      name: input.name,
      exercise_type: input.exercise_type,
      target_muscles: input.target_muscles ?? [],
      secondary_muscles: input.secondary_muscles ?? [],
      equipments: input.equipments ?? [],
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

/** Ensure a daily_goals row exists for a date; returns its id. */
export async function ensureDailyGoal(date = todayStr()): Promise<string> {
  const supa = supabaseBrowser();
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { data: existing } = await supa
    .from("daily_goals").select("id").eq("user_id", user.id).eq("date", date).maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await supa
    .from("daily_goals")
    .insert({ user_id: user.id, date, status: "planned" })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

/** Today's workout logs with exercise details. */
export async function getWorkoutLogs(date = todayStr()): Promise<WorkoutLogRow[]> {
  const { data } = await supabaseBrowser()
    .from("workout_logs")
    .select("*, exercises(*)")
    .eq("date", date)
    .order("created_at");
  return (data ?? []) as WorkoutLogRow[];
}

/** Add an exercise goal to a date's plan. */
export async function addWorkoutLog(input: {
  exercise_id: string;
  date?: string;
  target?: { reps?: number; sets?: number; distance?: number; duration?: number };
  notes?: string;
}): Promise<string> {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const date = input.date ?? todayStr();
  const dailyGoalId = await ensureDailyGoal(date);
  const { data, error } = await supabaseBrowser()
    .from("workout_logs")
    .insert({
      user_id: user.id,
      daily_goal_id: dailyGoalId,
      exercise_id: input.exercise_id,
      date,
      status: "incomplete",
      notes: input.notes ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function updateWorkoutLog(id: string, patch: Record<string, unknown>) {
  const { error } = await supabaseBrowser().from("workout_logs").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteWorkoutLog(id: string) {
  const { error } = await supabaseBrowser().from("workout_logs").delete().eq("id", id);
  if (error) throw error;
}

export async function logSet(input: {
  workout_log_id: string;
  set_number: number;
  reps?: number;
  weight?: number;
  duration_seconds?: number;
  rest_seconds?: number;
}) {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { error } = await supabaseBrowser().from("set_logs").insert({
    user_id: user.id,
    completed_at: new Date().toISOString(),
    ...input,
  });
  if (error) throw error;
}

/** Meal logs for a date. */
export async function getMealLogs(date = todayStr()) {
  const { data } = await supabaseBrowser()
    .from("meal_logs").select("*").eq("date", date).order("created_at");
  return data ?? [];
}

export async function addMealLog(input: {
  date?: string;
  meal_type: string;
  food_name: string;
  serving_size?: string;
  servings?: number;
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  fiber_g?: number;
  sugar_g?: number;
  sodium_mg?: number;
  food_item_id?: string;
  raw_data?: unknown;
}) {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { error } = await supabaseBrowser().from("meal_logs").insert({
    user_id: user.id,
    date: input.date ?? todayStr(),
    servings: input.servings ?? 1,
    ...input,
  });
  if (error) throw error;
}

export async function deleteMealLog(id: string) {
  const { error } = await supabaseBrowser().from("meal_logs").delete().eq("id", id);
  if (error) throw error;
}

/** Save a food to the user's food library. */
export async function saveFoodItem(input: Record<string, unknown>): Promise<string> {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { data, error } = await supabaseBrowser()
    .from("food_items").insert({ user_id: user.id, ...input }).select("id").single();
  if (error) throw error;
  return data.id;
}

export async function getHealthLog(date = todayStr()) {
  const { data } = await supabaseBrowser()
    .from("health_logs").select("*").eq("date", date).maybeSingle();
  return data;
}

export async function upsertHealthLog(date: string, patch: Record<string, unknown>) {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { error } = await supabaseBrowser()
    .from("health_logs")
    .upsert({ user_id: user.id, date, ...patch }, { onConflict: "user_id,date" });
  if (error) throw error;
}

export async function getBodyMeasurements(): Promise<BodyMeasurementRow[]> {
  const { data } = await supabaseBrowser()
    .from("body_measurements")
    .select("*")
    .order("date", { ascending: false });
  return (data ?? []) as BodyMeasurementRow[];
}

export async function saveBodyMeasurement(input: Partial<BodyMeasurementRow>): Promise<BodyMeasurementRow> {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const payload = { ...input, user_id: user.id };
  const query = input.id
    ? supabaseBrowser().from("body_measurements").update(payload).eq("id", input.id)
    : supabaseBrowser().from("body_measurements").insert(payload);
  const { data, error } = await query.select("*").single();
  if (error) throw error;
  return data as BodyMeasurementRow;
}

export async function deleteBodyMeasurement(id: string) {
  const { error } = await supabaseBrowser().from("body_measurements").delete().eq("id", id);
  if (error) throw error;
}

export async function getBodyFatResults(): Promise<BodyFatResultRow[]> {
  const { data } = await supabaseBrowser()
    .from("body_fat_results")
    .select("*")
    .order("date", { ascending: false });
  return (data ?? []) as BodyFatResultRow[];
}

export async function saveBodyFatResult(input: Partial<BodyFatResultRow>): Promise<BodyFatResultRow> {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { data, error } = await supabaseBrowser()
    .from("body_fat_results")
    .insert({ ...input, user_id: user.id, is_public: input.is_public ?? false })
    .select("*")
    .single();
  if (error) throw error;
  return data as BodyFatResultRow;
}

export async function deleteBodyFatResult(id: string) {
  const { error } = await supabaseBrowser().from("body_fat_results").delete().eq("id", id);
  if (error) throw error;
}

export async function getOwnPublicProfile(): Promise<PublicProfileRow | null> {
  const user = await getUser();
  if (!user) return null;
  const { data } = await supabaseBrowser()
    .from("public_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  return data as PublicProfileRow | null;
}

export async function upsertPublicProfile(input: Partial<PublicProfileRow>): Promise<PublicProfileRow> {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { data, error } = await supabaseBrowser()
    .from("public_profiles")
    .upsert({ ...input, user_id: user.id }, { onConflict: "user_id" })
    .select("*")
    .single();
  if (error) throw error;
  return data as PublicProfileRow;
}

export async function deleteOwnPublicProfile() {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { error } = await supabaseBrowser().from("public_profiles").delete().eq("user_id", user.id);
  if (error) throw error;
}

export async function getStrengthResults(): Promise<StrengthResultRow[]> {
  const { data } = await supabaseBrowser()
    .from("strength_results")
    .select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as StrengthResultRow[];
}

export async function saveStrengthResult(input: Omit<Partial<StrengthResultRow>, "user_id">): Promise<StrengthResultRow> {
  const user = await getUser();
  if (!user) throw new Error("Not signed in");
  const { data, error } = await supabaseBrowser()
    .from("strength_results")
    .insert({ ...input, user_id: user.id, is_public: input.is_public ?? false })
    .select("*")
    .single();
  if (error) throw error;
  return data as StrengthResultRow;
}

export async function updateStrengthResult(id: string, patch: Partial<StrengthResultRow>) {
  const { error } = await supabaseBrowser().from("strength_results").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteStrengthResult(id: string) {
  const { error } = await supabaseBrowser().from("strength_results").delete().eq("id", id);
  if (error) throw error;
}

/** Aggregates for progress charts and streaks over the last n days. */
export async function getRecentActivity(nDays = 30) {
  const days = lastNDays(nDays);
  const from = days[0];
  const supa = supabaseBrowser();

  const [workouts, meals, health] = await Promise.all([
    supa.from("workout_logs").select("date, status, completed_reps, completed_sets, completed_distance, completed_duration_seconds, calories_burned_estimate, exercises(name, target_muscles)").gte("date", from),
    supa.from("meal_logs").select("date, calories, protein_g, carbs_g, fat_g").gte("date", from),
    supa.from("health_logs").select("date, weight_kg, water_ml, sleep_hours, steps, resting_heart_rate").gte("date", from),
  ]);

  return {
    days,
    workouts: (workouts.data ?? []) as RecentWorkoutRow[],
    meals: (meals.data ?? []) as RecentMealRow[],
    health: (health.data ?? []) as RecentHealthRow[],
  };
}

/** Consecutive-day streak of completed workout logs ending today/yesterday. */
export function computeStreak(workouts: { date: string; status: string }[]) {
  const done = new Set(workouts.filter((w) => w.status === "completed").map((w) => w.date));
  let cursor = todayStr();
  if (!done.has(cursor)) cursor = addDays(cursor, -1); // allow "yesterday" anchor
  let streak = 0;
  while (done.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export async function getRoutines() {
  const { data } = await supabaseBrowser()
    .from("routines").select("*, routine_exercises(*, exercises(*))").order("created_at", { ascending: false });
  return data ?? [];
}

export async function signOut() {
  await supabaseBrowser().auth.signOut();
  window.location.href = "/login";
}
