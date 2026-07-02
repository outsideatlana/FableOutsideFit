export const FITNESS_GOAL_OPTIONS = [
  { label: "Build muscle", value: "muscle_gain" },
  { label: "Lose fat", value: "fat_loss" },
  { label: "Increase strength", value: "strength" },
  { label: "Improve endurance", value: "endurance" },
  { label: "Improve mobility", value: "mobility" },
  { label: "General fitness", value: "general_fitness" },
  { label: "Improve consistency", value: "consistency" },
  { label: "Improve nutrition", value: "nutrition" },
  { label: "Improve recovery", value: "recovery" },
  { label: "Improve walking/cardio", value: "walking_cardio" },
] as const;

export const MAX_FITNESS_GOALS = 4;
export const MAX_GOALS_MESSAGE = "You can choose up to 4 goals.";

export function validateDisplayName(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return { ok: false as const, error: "Display name is required." };
  return { ok: true as const, value: trimmed };
}

export function normalizeGoals(goals: string[]) {
  const seen = new Set<string>();
  return goals
    .map((g) => g.trim())
    .filter((g) => {
      if (!g || seen.has(g)) return false;
      seen.add(g);
      return true;
    })
    .slice(0, MAX_FITNESS_GOALS);
}

export function toggleGoal(goals: string[], goal: string) {
  const current = normalizeGoals(goals);
  if (current.includes(goal)) return { goals: current.filter((g) => g !== goal) };
  if (current.length >= MAX_FITNESS_GOALS) return { goals: current, error: MAX_GOALS_MESSAGE };
  return { goals: [...current, goal] };
}

export function resolvePrimaryGoal(goals: string[], primary?: string | null) {
  const normalized = normalizeGoals(goals);
  if (primary && normalized.includes(primary)) return primary;
  return normalized[0] ?? null;
}
