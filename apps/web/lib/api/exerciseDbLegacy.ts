// Legacy ExerciseDB — optional health check only, per spec.

import { rapidFetch } from "./rapid";

export async function legacyStatus() {
  return rapidFetch<Record<string, unknown>>({
    service: "exercisedb_legacy",
    host: "exercisedb.p.rapidapi.com",
    path: "/status",
    timeoutMs: 8000,
  });
}
