import { NextResponse } from "next/server";
import { withAuth, q, qNum } from "@/lib/api/route-helpers";
import { filterExercises } from "@/lib/api/exerciseDb";

export const GET = withAuth(async (req) => {
  const result = await filterExercises({
    name: q(req, "name"),
    keywords: q(req, "keywords"),
    targetMuscles: q(req, "targetMuscles"),
    secondaryMuscles: q(req, "secondaryMuscles"),
    exerciseType: q(req, "exerciseType"),
    bodyParts: q(req, "bodyParts"),
    equipments: q(req, "equipments"),
    limit: qNum(req, "limit"),
    after: q(req, "after"),
    before: q(req, "before"),
  });
  return NextResponse.json(result);
});
