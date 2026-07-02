// ExerciseDB V2 by AscendAPI — contracts confirmed from
// https://docs.ascendapi.com/api-reference/exercisedb-v2/exercisedb-v2.json

import { rapidFetch } from "./rapid";
import { cached, TTL } from "./cache";
import type { Exercise, ExerciseListMeta } from "@/lib/types";

const HOST = "edb-with-videos-and-images-by-ascendapi.p.rapidapi.com";
const SERVICE = "exercisedb";

interface EdbEnvelope<T> {
  success: boolean;
  meta?: {
    total?: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
    nextCursor?: string;
    previousCursor?: string;
  };
  data: T;
}

type RawExercise = Partial<Exercise> & { exerciseId: string; name: string };

function normalize(raw: RawExercise): Exercise {
  return {
    exerciseId: raw.exerciseId,
    name: raw.name,
    imageUrl: raw.imageUrl,
    imageUrls: raw.imageUrls,
    videoUrl: raw.videoUrl,
    equipments: raw.equipments ?? [],
    bodyParts: raw.bodyParts ?? [],
    exerciseType: raw.exerciseType,
    targetMuscles: raw.targetMuscles ?? [],
    secondaryMuscles: raw.secondaryMuscles ?? [],
    keywords: raw.keywords,
    overview: raw.overview,
    instructions: raw.instructions,
    exerciseTips: raw.exerciseTips,
    variations: raw.variations,
    relatedExerciseIds: raw.relatedExerciseIds,
  };
}

export interface ExerciseFilter {
  name?: string;
  keywords?: string;
  targetMuscles?: string;
  secondaryMuscles?: string;
  exerciseType?: string;
  bodyParts?: string;
  equipments?: string;
  limit?: number;
  after?: string;
  before?: string;
}

export async function filterExercises(filter: ExerciseFilter) {
  const params = { ...filter, limit: Math.min(Math.max(filter.limit ?? 12, 1), 25) };
  return cached(SERVICE, "exercises", params, TTL.exerciseSearch, async () => {
    const res = await rapidFetch<EdbEnvelope<RawExercise[]>>({
      service: SERVICE,
      host: HOST,
      path: "/api/v1/exercises",
      query: params as Record<string, string | number | undefined>,
    });
    return {
      exercises: (res.data ?? []).map(normalize),
      meta: (res.meta ?? {}) as ExerciseListMeta,
    };
  });
}

export async function searchExercises(search: string) {
  return cached(SERVICE, "search", { search }, TTL.exerciseSearch, async () => {
    const res = await rapidFetch<EdbEnvelope<RawExercise[]>>({
      service: SERVICE,
      host: HOST,
      path: "/api/v1/exercises/search",
      query: { search },
    });
    return { exercises: (res.data ?? []).map(normalize) };
  });
}

export async function getExercise(exerciseId: string) {
  return cached(SERVICE, "detail", { exerciseId }, TTL.exerciseDetail, async () => {
    const res = await rapidFetch<EdbEnvelope<RawExercise>>({
      service: SERVICE,
      host: HOST,
      path: `/api/v1/exercises/${encodeURIComponent(exerciseId)}`,
    });
    return normalize(res.data);
  });
}

async function taxonomy(path: string, endpoint: string) {
  return cached(SERVICE, endpoint, {}, TTL.taxonomy, async () => {
    const res = await rapidFetch<EdbEnvelope<{ name: string; imageUrl?: string }[]>>({
      service: SERVICE,
      host: HOST,
      path,
    });
    return res.data ?? [];
  });
}

export const getBodyParts = () => taxonomy("/api/v1/bodyparts", "bodyparts");
export const getEquipments = () => taxonomy("/api/v1/equipments", "equipments");
export const getExerciseTypes = () => taxonomy("/api/v1/exercisetypes", "exercisetypes");
export const getMuscles = () => taxonomy("/api/v1/muscles", "muscles");

export async function getStatus() {
  return rapidFetch<{ status: string }>({
    service: SERVICE,
    host: HOST,
    path: "/api/v1/liveness",
    timeoutMs: 8000,
  });
}
