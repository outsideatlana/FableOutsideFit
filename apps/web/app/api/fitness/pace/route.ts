import { NextResponse } from "next/server";
import { withAuth, q, qNum } from "@/lib/api/route-helpers";
import { pace, fmtTime } from "@/lib/calc";

export const GET = withAuth(async (req) => {
  const distance = qNum(req, "distance");
  const seconds = qNum(req, "seconds");
  const unit = q(req, "unit") === "km" ? "km" : "mi";
  if (!distance || !seconds) {
    return NextResponse.json({ error: "distance and seconds are required.", friendly: true }, { status: 400 });
  }
  const result = pace(distance, seconds, unit);
  return NextResponse.json({
    ...result,
    paceFormatted: `${fmtTime(result.paceSecondsPerUnit)} /${unit}`,
    speedFormatted: `${Math.round(result.speedPerHour * 10) / 10} ${unit}/h`,
    estimatedRaces: result.estimatedRaces.map((r) => ({ ...r, formatted: fmtTime(r.seconds) })),
  });
});
