import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/route-helpers";
import { getExercise } from "@/lib/api/exerciseDb";

export const GET = withAuth(async (_req, _user, ctx) => {
  const { id } = await ctx.params;
  return NextResponse.json(await getExercise(id));
});
