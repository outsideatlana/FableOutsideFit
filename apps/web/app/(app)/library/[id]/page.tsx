"use client";

// Exercise detail — 720p image, video demo, instructions, tips, variations,
// related exercises, and the Muscle Visualizer activation diagram.

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Btn, Card, Chip, Notice, PageTitle, SectionTitle, Spinner, C } from "@/components/ui";
import { addWorkoutLog, getProfile, importExercise } from "@/lib/data";
import type { Exercise } from "@/lib/types";

export default function ExerciseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [ex, setEx] = useState<Exercise | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gender, setGender] = useState("male");
  const [added, setAdded] = useState(false);
  const [related, setRelated] = useState<Exercise[]>([]);

  useEffect(() => {
    void (async () => {
      const profile = await getProfile().catch(() => null);
      if (profile?.muscle_model_gender) setGender(profile.muscle_model_gender);
      const res = await fetch(`/api/exercises/${encodeURIComponent(id)}`);
      const json = await res.json();
      if (json.error) {
        setError(json.error);
        return;
      }
      setEx(json);
      // fetch a few related exercises for the footer
      const rel: Exercise[] = [];
      for (const rid of (json.relatedExerciseIds ?? []).slice(0, 4)) {
        const r = await fetch(`/api/exercises/${encodeURIComponent(rid)}`).then((x) => x.json()).catch(() => null);
        if (r && !r.error) rel.push(r);
      }
      setRelated(rel);
    })();
  }, [id]);

  if (error) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Notice tone="warn">{error}</Notice>
        <Btn variant="outline" onClick={() => router.push("/library")}>Back to Library</Btn>
      </div>
    );
  }
  if (!ex) return <Spinner label="Loading exercise..." />;

  // 720p for detail pages per the media rules; fall back down the ladder.
  const heroImage = ex.imageUrls?.["720p"] ?? ex.imageUrls?.["480p"] ?? ex.imageUrl;
  const muscleImg = ex.targetMuscles.length > 0
    ? `/api/muscle-visualizer/workout?targetMuscles=${encodeURIComponent(ex.targetMuscles.join(","))}` +
      `&secondaryMuscles=${encodeURIComponent(ex.secondaryMuscles.join(","))}` +
      `&targetMusclesColor=%23E74C3C&secondaryMusclesColor=%23F39C12&gender=${gender}&size=medium&format=png`
    : null;

  const addToToday = async () => {
    const localId = await importExercise(ex);
    await addWorkoutLog({ exercise_id: localId, notes: "target: 30" });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <PageTitle>{ex.name}</PageTitle>
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {ex.bodyParts.map((b) => <Chip key={b} label={b} color={C.purple} />)}
            {ex.equipments.map((e) => <Chip key={e} label={e} color={C.mute} />)}
            {ex.exerciseType && <Chip label={ex.exerciseType} color={C.cyan} />}
          </div>
        </div>
        <Btn onClick={addToToday} variant={added ? "outline" : "primary"}>
          <Plus size={14} /> {added ? "Added!" : "Add to today"}
        </Btn>
      </div>

      {/* Media */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {heroImage ? (
          <Card className="p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImage} alt={ex.name} className="rounded-lg w-full object-cover" />
          </Card>
        ) : (
          <Card className="flex items-center justify-center min-h-40">
            <span className="text-sm" style={{ color: C.mute }}>No image available</span>
          </Card>
        )}
        {muscleImg && (
          <Card className="p-2 flex flex-col items-center justify-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={muscleImg} alt="Muscle activation diagram" className="rounded-lg max-h-72"
              onError={(e) => { (e.target as HTMLImageElement).parentElement!.style.display = "none"; }} />
            <div className="flex gap-3 text-xs" style={{ color: C.mute }}>
              <span><span style={{ color: "#E74C3C" }}>●</span> Primary</span>
              <span><span style={{ color: "#F39C12" }}>●</span> Secondary</span>
            </div>
          </Card>
        )}
      </div>

      {ex.videoUrl && (
        <Card className="p-2">
          <video src={ex.videoUrl} controls muted playsInline className="rounded-lg w-full" />
        </Card>
      )}

      {/* Muscles */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <div className="text-xs uppercase tracking-widest mb-2" style={{ color: C.mute }}>Target muscles</div>
          <div className="flex gap-1.5 flex-wrap">
            {ex.targetMuscles.map((m) => <Chip key={m} label={m} color={C.red} />)}
          </div>
        </Card>
        <Card>
          <div className="text-xs uppercase tracking-widest mb-2" style={{ color: C.mute }}>Secondary muscles</div>
          <div className="flex gap-1.5 flex-wrap">
            {ex.secondaryMuscles.length > 0
              ? ex.secondaryMuscles.map((m) => <Chip key={m} label={m} color={C.amber} />)
              : <span className="text-xs" style={{ color: C.mute }}>—</span>}
          </div>
        </Card>
      </div>

      {ex.overview && (
        <Card>
          <SectionTitle>Overview</SectionTitle>
          <p className="text-sm leading-relaxed" style={{ color: C.ink2 }}>{ex.overview}</p>
        </Card>
      )}

      {(ex.instructions?.length ?? 0) > 0 && (
        <Card>
          <SectionTitle>Instructions</SectionTitle>
          <ol className="space-y-2">
            {ex.instructions!.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm" style={{ color: C.ink2 }}>
                <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                  style={{ background: C.blue + "20", color: C.blue }}>{i + 1}</span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {(ex.exerciseTips?.length ?? 0) > 0 && (
        <Card style={{ border: `1px solid ${C.cyan}20`, background: C.cyan + "06" }}>
          <SectionTitle>Tips</SectionTitle>
          <ul className="space-y-1.5">
            {ex.exerciseTips!.map((tip, i) => (
              <li key={i} className="text-sm flex gap-2" style={{ color: C.ink2 }}>
                <span style={{ color: C.cyan }}>•</span> {tip}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {(ex.variations?.length ?? 0) > 0 && (
        <Card>
          <SectionTitle>Variations</SectionTitle>
          <div className="flex gap-1.5 flex-wrap">
            {ex.variations!.map((v) => <Chip key={v} label={v} color={C.purple} />)}
          </div>
        </Card>
      )}

      {related.length > 0 && (
        <div>
          <SectionTitle>Related exercises</SectionTitle>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {related.map((r) => (
              <Link key={r.exerciseId} href={`/library/${r.exerciseId}`}>
                <Card className="p-2 hover:border-blue-500/30 transition-all">
                  <div className="w-full aspect-square rounded-lg overflow-hidden mb-2" style={{ background: C.card2 }}>
                    {r.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.imageUrl} alt={r.name} loading="lazy" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="text-xs font-semibold line-clamp-2" style={{ color: C.ink2 }}>{r.name}</div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
