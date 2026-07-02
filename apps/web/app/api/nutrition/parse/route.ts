import { NextResponse } from "next/server";
import { withAuth, q } from "@/lib/api/route-helpers";
import { parseMeal } from "@/lib/api/apiNinjasNutrition";

export const GET = withAuth(async (req) => {
  const query = q(req, "query") ?? q(req, "q");
  if (!query) {
    return NextResponse.json({ error: "query is required.", friendly: true }, { status: 400 });
  }
  return NextResponse.json(await parseMeal(query));
});
