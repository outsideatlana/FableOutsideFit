"use client";

// Exercise Library — ExerciseDB V2 via internal API routes.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Btn, Card, Chip, EmptyState, Notice, PageTitle, Spinner, C } from "@/components/ui";
import { addWorkoutLog, importExercise } from "@/lib/data";
import type { Exercise, ExerciseListMeta } from "@/lib/types";

interface Taxonomy { name: string }

export default function LibraryPage() {
  const [search, setSearch] = useState("");
  const [bodyPart, setBodyPart] = useState("");
  const [equipment, setEquipment] = useState("");
  const [muscle, setMuscle] = useState("");
  const [bodyParts, setBodyParts] = useState<Taxonomy[]>([]);
  const [equipments, setEquipments] = useState<Taxonomy[]>([]);
  const [muscles, setMuscles] = useState<Taxonomy[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [meta, setMeta] = useState<ExerciseListMeta>({});
  const [cursor, setCursor] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  // taxonomies (cached server-side for a week)
  useEffect(() => {
    void (async () => {
      try {
        const [bp, eq, mu] = await Promise.all([
          fetch("/api/exercises/bodyparts").then((r) => r.json()),
          fetch("/api/exercises/equipments").then((r) => r.json()),
          fetch("/api/exercises/muscles").then((r) => r.json()),
        ]);
        if (bp.items) setBodyParts(bp.items);
        if (eq.items) setEquipments(eq.items);
        if (mu.items) setMuscles(mu.items);
        if (bp.error) setApiError(bp.error);
      } catch {
        setApiError("Could not load the exercise catalog.");
      }
    })();
  }, []);

  const load = useCallback(async (after?: string) => {
    setLoading(true);
    setApiError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("name", search);
      if (bodyPart) params.set("bodyParts", bodyPart);
      if (equipment) params.set("equipments", equipment);
      if (muscle) params.set("targetMuscles", muscle);
      params.set("limit", "24");
      if (after) params.set("after", after);
      const res = await fetch(`/api/exercises/filter?${params}`);
      const json = await res.json();
      if (json.error) {
        setApiError(json.error);
        setExercises(after ? exercises : []);
      } else {
        setExercises(after ? [...exercises, ...json.exercises] : json.exercises);
        setMeta(json.meta ?? {});
        setCursor(json.meta?.nextCursor);
      }
    } catch {
      setApiError("Could not reach the exercise catalog.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, bodyPart, equipment, muscle, exercises]);

  useEffect(() => {
    const t = setTimeout(() => void load(), search ? 400 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, bodyPart, equipment, muscle]);

  const addToToday = async (ex: Exercise) => {
    const localId = await importExercise(ex);
    await addWorkoutLog({ exercise_id: localId, notes: "target: 30" });
    setAddedId(ex.exerciseId);
    setTimeout(() => setAddedId(null), 1500);
  };

  const filterRow = (label: string, items: Taxonomy[], value: string, set: (v: string) => void) => (
    <div className="flex gap-2 flex-wrap items-center">
      <span className="text-xs uppercase tracking-widest w-20 shrink-0" style={{ color: C.mute }}>{label}</span>
      <Chip label="All" color={C.blue} active={value === ""} onClick={() => set("")} />
      {items.slice(0, 12).map((i) => (
        <Chip key={i.name} label={i.name} color={C.blue} active={value === i.name} onClick={() => set(i.name)} />
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageTitle>Exercise Library</PageTitle>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: C.mute }} />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search 11,000+ exercises..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none"
          style={{ background: C.card, border: `1px solid ${C.border}`, color: C.ink }} />
      </div>

      <div className="space-y-2">
        {filterRow("Body part", bodyParts, bodyPart, setBodyPart)}
        {filterRow("Equipment", equipments, equipment, setEquipment)}
        {filterRow("Muscle", muscles, muscle, setMuscle)}
      </div>

      {apiError && <Notice tone="warn">{apiError} Your saved exercises and workouts still work.</Notice>}

      {loading && exercises.length === 0 ? (
        <Spinner label="Searching exercises..." />
      ) : exercises.length === 0 && !apiError ? (
        <EmptyState title="No exercises found" sub="Try a different search or clear the filters." />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {exercises.map((ex) => (
              <Card key={ex.exerciseId} className="flex gap-4">
                <Link href={`/library/${ex.exerciseId}`} className="shrink-0">
                  <div className="w-16 h-16 rounded-lg overflow-hidden flex items-center justify-center"
                    style={{ background: C.card2 }}>
                    {ex.imageUrl ? (
                      // 360p-tier thumbnails in list views per media rules
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ex.imageUrl} alt={ex.name} loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs" style={{ color: C.mute }}>No image</span>
                    )}
                  </div>
                </Link>
                <div className="flex-1 min-w-0">
                  <Link href={`/library/${ex.exerciseId}`}>
                    <div className="font-semibold text-sm hover:underline" style={{ color: C.ink }}>{ex.name}</div>
                  </Link>
                  <div className="text-xs mt-0.5 capitalize" style={{ color: C.mute }}>
                    {ex.equipments.join(", ") || "No equipment"}
                  </div>
                  <div className="flex gap-1 mt-1.5 flex-wrap">
                    {ex.targetMuscles.slice(0, 3).map((m) => <Chip key={m} label={m} color={C.blue} />)}
                  </div>
                </div>
                <button onClick={() => addToToday(ex)} aria-label="Add to today"
                  className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer self-center"
                  style={{
                    background: addedId === ex.exerciseId ? C.green + "30" : C.blue + "20",
                    color: addedId === ex.exerciseId ? C.green : C.blue,
                  }}>
                  <Plus size={14} />
                </button>
              </Card>
            ))}
          </div>
          {meta.hasNextPage && cursor && (
            <div className="flex justify-center">
              <Btn variant="outline" onClick={() => load(cursor)} disabled={loading}>
                {loading ? "Loading..." : "Load more"}
              </Btn>
            </div>
          )}
        </>
      )}
    </div>
  );
}
