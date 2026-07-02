import { NextResponse } from "next/server";
import { withAuth, qNum } from "@/lib/api/route-helpers";
import { oneRepMax } from "@/lib/api/workoutCalculator";

export const GET = withAuth(async (req) => {
  const weight = qNum(req, "weight");
  const reps = qNum(req, "reps");
  if (!weight || !reps || reps < 1 || reps > 30) {
    return NextResponse.json({ error: "weight and reps (1–30) are required.", friendly: true }, { status: 400 });
  }
  const result = await oneRepMax(weight, reps);
  const percentages = Array.from({ length: 11 }, (_, i) => {
    const pct = 100 - i * 5;
    return { pct, weight: Math.round((result.average * pct) / 100) };
  });
  return NextResponse.json({ ...result, percentages });
});
