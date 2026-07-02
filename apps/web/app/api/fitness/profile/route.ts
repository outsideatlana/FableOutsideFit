import { NextResponse } from "next/server";
import { withAuth, q, qNum } from "@/lib/api/route-helpers";
import { fitnessProfile } from "@/lib/api/workoutCalculator";
import { supabaseServer } from "@/lib/supabase/server";

export const GET = withAuth(async (req, user) => {
  // Build from explicit query params, falling back to the saved profile.
  const supa = await supabaseServer();
  const { data: profile } = await supa
    .from("profiles")
    .select("age, gender, height_cm, weight_kg, activity_level, fitness_goal")
    .eq("id", user.id)
    .maybeSingle();

  const weight_kg = qNum(req, "weight_kg") ?? Number(profile?.weight_kg);
  const height_cm = qNum(req, "height_cm") ?? Number(profile?.height_cm);
  const age = qNum(req, "age") ?? Number(profile?.age);
  const gender = q(req, "gender") ?? profile?.gender ?? "male";
  const activity_level = q(req, "activity_level") ?? profile?.activity_level ?? "moderate";
  const goalMap: Record<string, string> = {
    fat_loss: "lose", muscle_gain: "gain", strength: "gain",
    endurance: "maintain", general_fitness: "maintain", mobility: "maintain", beginner_fitness: "maintain",
  };
  const goal = q(req, "goal") ?? goalMap[profile?.fitness_goal ?? ""] ?? "maintain";

  if (!Number.isFinite(weight_kg) || !Number.isFinite(height_cm) || !Number.isFinite(age)) {
    return NextResponse.json(
      { error: "Complete your profile (age, height, weight) to see fitness metrics.", friendly: true, needsProfile: true },
      { status: 400 }
    );
  }

  const result = await fitnessProfile({
    weight_kg, height_cm, age, gender, activity_level, goal,
    body_fat_pct: qNum(req, "body_fat_pct"),
    waist_cm: qNum(req, "waist_cm"),
    neck_cm: qNum(req, "neck_cm"),
    hip_cm: qNum(req, "hip_cm"),
  });

  // Snapshot for history/progress; ignore failures (e.g. one per day is plenty)
  await supa.from("fitness_profile_results").insert({
    user_id: user.id,
    bmi: result.bmi ?? null,
    bmi_category: result.bmiCategory ?? null,
    bmr: result.bmr ?? null,
    tdee: result.tdee ?? null,
    target_calories: result.targetCalories ?? null,
    protein_target_g: result.macros?.protein_g ?? null,
    carbs_target_g: result.macros?.carbs_g ?? null,
    fat_target_g: result.macros?.fat_g ?? null,
    water_target_ml: result.waterTargetMl ?? null,
    body_fat_pct: result.bodyFatPct ?? null,
    lean_body_mass: result.leanBodyMassKg ?? null,
    ffmi: result.ffmi ?? null,
    raw_data: result.source === "api" ? (result.raw ?? null) : null,
  });

  return NextResponse.json({ profile: result });
});
