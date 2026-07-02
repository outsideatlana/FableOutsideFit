import { NextResponse } from "next/server";
import { withAuth, q } from "@/lib/api/route-helpers";
import { searchExercises } from "@/lib/api/exerciseDb";

export const GET = withAuth(async (req) => {
  const search = q(req, "q") ?? q(req, "search") ?? "";
  if (!search) return NextResponse.json({ exercises: [] });
  return NextResponse.json(await searchExercises(search));
});
