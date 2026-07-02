import { NextResponse } from "next/server";
import { withAuth, q } from "@/lib/api/route-helpers";
import { getRecipe } from "@/lib/api/fatSecret";

export const GET = withAuth(async (req) => {
  const id = q(req, "id") ?? q(req, "recipe_id");
  if (!id) {
    return NextResponse.json({ error: "id is required.", friendly: true }, { status: 400 });
  }
  return NextResponse.json({ recipe: await getRecipe(id) });
});
