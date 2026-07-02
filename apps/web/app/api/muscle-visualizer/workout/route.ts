import { NextResponse } from "next/server";
import { withAuth, q } from "@/lib/api/route-helpers";
import { workoutVisualization, toVisualizerMuscles } from "@/lib/api/muscleVisualizer";

// Proxies the workout-activation diagram as image bytes so the RapidAPI key
// never reaches the client. <img src="/api/muscle-visualizer/workout?..."> works.
export const GET = withAuth(async (req) => {
  const target = (q(req, "targetMuscles") ?? "").split(",").filter(Boolean);
  if (target.length === 0) {
    return NextResponse.json({ error: "targetMuscles is required.", friendly: true }, { status: 400 });
  }
  const secondary = (q(req, "secondaryMuscles") ?? "").split(",").filter(Boolean);

  const img = await workoutVisualization({
    targetMuscles: toVisualizerMuscles(target),
    targetMusclesColor: q(req, "targetMusclesColor") ?? "#E74C3C",
    secondaryMuscles: toVisualizerMuscles(secondary),
    secondaryMusclesColor: q(req, "secondaryMusclesColor") ?? "#F39C12",
    gender: q(req, "gender") === "female" ? "female" : "male",
    background: q(req, "background") ?? "transparent",
    size: (q(req, "size") as "small" | "medium" | "large" | "xlarge") ?? "medium",
    format: (q(req, "format") as "jpeg" | "png" | "webp") ?? "png",
  });

  return new NextResponse(Buffer.from(img.base64, "base64"), {
    headers: {
      "Content-Type": img.contentType,
      "Cache-Control": "private, max-age=86400",
    },
  });
});
