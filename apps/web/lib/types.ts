// Internal normalized types — external API payloads are converted into these
// before use or storage. Raw payloads live only in optional `raw` fields.

export interface Exercise {
  exerciseId: string;
  name: string;
  imageUrl?: string;
  imageUrls?: Partial<Record<"360p" | "480p" | "720p" | "1080p", string>>;
  videoUrl?: string;
  equipments: string[];
  bodyParts: string[];
  exerciseType?: string;
  targetMuscles: string[];
  secondaryMuscles: string[];
  keywords?: string[];
  overview?: string;
  instructions?: string[];
  exerciseTips?: string[];
  variations?: string[];
  relatedExerciseIds?: string[];
}

export interface ExerciseListMeta {
  total?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  nextCursor?: string;
  previousCursor?: string;
}

export interface FoodItem {
  source: "myfitnesspal2" | "api_ninjas" | "fatsecret" | "custom";
  externalId?: string;
  name: string;
  brand?: string;
  servingSize?: string;
  servings: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g?: number;
  sugar_g?: number;
  sodium_mg?: number;
  raw?: unknown;
}

export interface Recipe {
  source: "fatsecret4" | "custom";
  recipeId?: string;
  name: string;
  servings: number;
  caloriesPerServing: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  ingredients: string[];
  instructions: string[];
  raw?: unknown;
}

export interface AiPlanExercise {
  name: string;
  sets?: number;
  reps?: string | number;
  rest?: string | number;
  notes?: string;
  matchedExerciseId?: string; // ExerciseDB match if found
}

export interface AiPlanDay {
  day: string;
  focus?: string;
  exercises: AiPlanExercise[];
}

export interface AiWorkoutPlan {
  name: string;
  goal?: string;
  fitnessLevel?: string;
  daysPerWeek?: number;
  days: AiPlanDay[];
  notes?: string[];
  raw?: unknown;
}

export interface FitnessProfile {
  bmi?: number;
  bmiCategory?: string;
  bmr?: number;
  bmrFormulas?: Record<string, number>;
  tdee?: number;
  tdeeByActivity?: Record<string, number>;
  targetCalories?: number;
  macros?: { protein_g: number; carbs_g: number; fat_g: number };
  idealWeightKg?: Record<string, number>;
  bodyFatPct?: number;
  leanBodyMassKg?: number;
  ffmi?: number;
  waterTargetMl?: number;
  source: "api" | "local";
  raw?: unknown;
}

export interface ApiError {
  error: string;
  friendly: boolean;
  service?: string;
}

export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const GOALS = [
  { label: "Build muscle", value: "muscle_gain" },
  { label: "Lose fat", value: "fat_loss" },
  { label: "Get stronger", value: "strength" },
  { label: "Improve stamina", value: "endurance" },
  { label: "General fitness", value: "general_fitness" },
  { label: "Mobility", value: "mobility" },
  { label: "Just starting out", value: "beginner_fitness" },
] as const;
