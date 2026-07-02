import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/route-helpers";
import { generateWorkoutPlan } from "@/lib/api/fitEngine";
import { supabaseServer } from "@/lib/supabase/server";

export const POST = withAuth(async (req, user) => {
  const body = await req.json();

  const required = ["age", "gender", "weight_kg", "goal", "fitness_level", "equipment", "days_per_week"];
  for (const field of required) {
    if (body[field] === undefined || body[field] === "") {
      return NextResponse.json({ error: `Missing field: ${field}`, friendly: true }, { status: 400 });
    }
  }

  const plan = await generateWorkoutPlan({
    age: Number(body.age),
    gender: String(body.gender),
    weight_kg: Number(body.weight_kg),
    height_cm: body.height_cm ? Number(body.height_cm) : undefined,
    goal: String(body.goal),
    fitness_level: String(body.fitness_level),
    equipment: String(body.equipment),
    days_per_week: Number(body.days_per_week),
    injuries: body.injuries ? String(body.injuries) : undefined,
    preferences: body.preferences ? String(body.preferences) : undefined,
    time_per_workout_minutes: body.time_per_workout_minutes ? Number(body.time_per_workout_minutes) : undefined,
    target_muscles: body.target_muscles ? String(body.target_muscles) : undefined,
    exercises_to_avoid: body.exercises_to_avoid ? String(body.exercises_to_avoid) : undefined,
  });

  // Persist the generated plan so it survives page reloads; saving as a
  // routine is a separate, explicit user action (save/replace/merge).
  const supa = await supabaseServer();
  const { data: saved } = await supa
    .from("ai_workout_plans")
    .insert({
      user_id: user.id,
      name: plan.name,
      goal: plan.goal,
      fitness_level: plan.fitnessLevel,
      days_per_week: plan.daysPerWeek,
      equipment: String(body.equipment),
      injuries: body.injuries ?? null,
      preferences: body.preferences ?? null,
      plan_data: { days: plan.days, notes: plan.notes ?? [], raw: plan.raw },
    })
    .select("id")
    .single();

  return NextResponse.json({ plan, planId: saved?.id ?? null });
});
