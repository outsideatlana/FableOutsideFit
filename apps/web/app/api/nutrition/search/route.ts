import { NextResponse } from "next/server";
import { withAuth, q, qNum } from "@/lib/api/route-helpers";
import { searchFoods } from "@/lib/api/myFitnessPal";

export const GET = withAuth(async (req) => {
  const keyword = q(req, "keyword") ?? q(req, "q");
  if (!keyword) return NextResponse.json({ foods: [], page: 1 });
  return NextResponse.json(await searchFoods(keyword, qNum(req, "page") ?? 1));
});
