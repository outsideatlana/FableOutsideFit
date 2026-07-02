import { NextResponse } from "next/server";
import { withAuth, q } from "@/lib/api/route-helpers";
import { highlightVisualization, toVisualizerMuscles } from "@/lib/api/muscleVisualizer";

export const GET = withAuth(async (req) => {
  const muscles = (q(req, "muscles") ?? "").split(",").filter(Boolean);
  if (muscles.length === 0) {
    return NextResponse.json({ error: "muscles is required.", friendly: true }, { status: 400 });
  }

  const img = await highlightVisualization({
    muscles: toVisualizerMuscles(muscles),
    color: q(req, "color") ?? "#3B82F6",
    gender: q(req, "gender") === "female" ? "female" : "male",
    background: q(req, "background") ?? "transparent",
    size: (q(req, "size") as "small" | "medium" | "large" | "xlarge") ?? "medium",
    format: (q(req, "format") as "jpeg" | "png" | "webp") ?? "png",
  });

  return new NextResponse(Buffer.from(img.base64, "base64"), {
    headers: { "Content-Type": img.contentType, "Cache-Control": "private, max-age=86400" },
  });
});
