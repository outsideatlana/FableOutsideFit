import { NextResponse } from "next/server";
import { withAuth, qNum } from "@/lib/api/route-helpers";
import { heartRateZones } from "@/lib/calc";

export const GET = withAuth(async (req) => {
  const age = qNum(req, "age");
  if (!age || age < 10 || age > 100) {
    return NextResponse.json({ error: "age (10–100) is required.", friendly: true }, { status: 400 });
  }
  return NextResponse.json(heartRateZones(age, qNum(req, "resting_hr")));
});
