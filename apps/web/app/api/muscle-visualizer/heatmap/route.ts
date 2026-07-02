import { NextResponse } from "next/server";
import { withAuth, q } from "@/lib/api/route-helpers";
import { heatmapVisualization, toVisualizerMuscles } from "@/lib/api/muscleVisualizer";

// muscles=CHEST,BACK&colors=%23ef4444,%23f59e0b — one color per muscle.
export const GET = withAuth(async (req) => {
  const muscles = (q(req, "muscles") ?? "").split(",").filter(Boolean);
  const colors = (q(req, "colors") ?? "").split(",").filter(Boolean);
  if (muscles.length === 0 || colors.length !== muscles.length) {
    return NextResponse.json(
      { error: "muscles and colors must be same-length comma lists.", friendly: true },
      { status: 400 }
    );
  }

  const img = await heatmapVisualization({
    muscles: toVisualizerMuscles(muscles),
    colors,
    gender: q(req, "gender") === "female" ? "female" : "male",
    background: q(req, "background") ?? "transparent",
    size: (q(req, "size") as "small" | "medium" | "large" | "xlarge") ?? "large",
    format: (q(req, "format") as "jpeg" | "png" | "webp") ?? "png",
  });

  return new NextResponse(Buffer.from(img.base64, "base64"), {
    headers: { "Content-Type": img.contentType, "Cache-Control": "private, max-age=3600" },
  });
});
