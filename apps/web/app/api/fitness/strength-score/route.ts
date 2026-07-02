import { NextResponse } from "next/server";
import { withAuth, q, qNum } from "@/lib/api/route-helpers";
import { wilksScore, dotsScore, lbToKg } from "@/lib/calc";

// Wilks + DOTS computed locally (published coefficient formulas — no API needed).
export const GET = withAuth(async (req) => {
  const bodyWeight = qNum(req, "body_weight");
  const squat = qNum(req, "squat") ?? 0;
  const bench = qNum(req, "bench") ?? 0;
  const deadlift = qNum(req, "deadlift") ?? 0;
  const total = qNum(req, "total") ?? squat + bench + deadlift;
  const gender = q(req, "gender") === "female" ? "female" : "male";
  const units = q(req, "units") === "kg" ? "kg" : "lb";

  if (!bodyWeight || total <= 0) {
    return NextResponse.json(
      { error: "body_weight and at least one lift are required.", friendly: true },
      { status: 400 }
    );
  }

  const bwKg = units === "kg" ? bodyWeight : lbToKg(bodyWeight);
  const totalKg = units === "kg" ? total : lbToKg(total);
  const wilks = wilksScore(bwKg, totalKg, gender);
  const dots = dotsScore(bwKg, totalKg, gender);

  const level =
    dots >= 450 ? "Elite" :
    dots >= 375 ? "Advanced" :
    dots >= 300 ? "Intermediate" :
    dots >= 225 ? "Novice" : "Beginner";

  return NextResponse.json({
    totalKg: Math.round(totalKg * 10) / 10,
    wilks: Math.round(wilks * 10) / 10,
    dots: Math.round(dots * 10) / 10,
    level,
    note: "Wilks 2020 and DOTS formulas; IPF GL requires event context and is not included.",
  });
});
