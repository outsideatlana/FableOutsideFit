// Local fitness formulas — used as fallbacks when the Workout & Fitness
// Calculator API is unavailable, and for instant client-side estimates.
// All outputs are estimates, not medical advice.

export function bmi(weightKg: number, heightCm: number) {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function bmiCategory(v: number) {
  if (v < 18.5) return "Underweight";
  if (v < 25) return "Normal";
  if (v < 30) return "Overweight";
  return "Obese";
}

/** Mifflin-St Jeor */
export function bmrMifflin(weightKg: number, heightCm: number, age: number, gender: string) {
  const s = gender === "female" ? -161 : 5;
  return 10 * weightKg + 6.25 * heightCm - 5 * age + s;
}

/** Revised Harris-Benedict */
export function bmrHarris(weightKg: number, heightCm: number, age: number, gender: string) {
  return gender === "female"
    ? 447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.33 * age
    : 88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * age;
}

export const ACTIVITY_FACTORS: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function tdee(bmrVal: number, activityLevel: string) {
  return bmrVal * (ACTIVITY_FACTORS[activityLevel] ?? 1.55);
}

export function targetCalories(tdeeVal: number, goal: string) {
  switch (goal) {
    case "fat_loss": return tdeeVal - 500;
    case "muscle_gain": return tdeeVal + 300;
    case "strength": return tdeeVal + 150;
    default: return tdeeVal;
  }
}

/** Simple goal-aware macro split (g). */
export function macroSplit(calories: number, weightKg: number, goal: string) {
  const protein_g = Math.round(weightKg * (goal === "muscle_gain" || goal === "strength" ? 2.0 : 1.6));
  const fat_g = Math.round((calories * 0.27) / 9);
  const carbs_g = Math.round(Math.max(0, calories - protein_g * 4 - fat_g * 9) / 4);
  return { protein_g, carbs_g, fat_g };
}

/** ~35 ml per kg bodyweight. */
export function waterTargetMl(weightKg: number) {
  return Math.round(weightKg * 35);
}

/** Epley / Brzycki / Lombardi 1RM estimates. */
export function oneRepMax(weight: number, reps: number) {
  if (reps <= 1) return { epley: weight, brzycki: weight, lombardi: weight, average: weight };
  const epley = weight * (1 + reps / 30);
  const brzycki = weight * (36 / (37 - Math.min(reps, 36)));
  const lombardi = weight * Math.pow(reps, 0.1);
  return { epley, brzycki, lombardi, average: (epley + brzycki + lombardi) / 3 };
}

/** Wilks 2020 coefficients (kg). */
export function wilksScore(bodyWeightKg: number, totalKg: number, gender: string) {
  const c = gender === "female"
    ? [-125.4255398, 13.71219419, -0.03307250631, -0.001050400051, 9.38773881462799e-6, -2.3334613884954e-8]
    : [47.4617885411949, 8.47206137941125, 0.073694103462609, -0.00139583381094385, 7.07665973070743e-6, -1.20804336482315e-8];
  const x = Math.min(Math.max(bodyWeightKg, 40), 200);
  const denom = c[0] + c[1] * x + c[2] * x ** 2 + c[3] * x ** 3 + c[4] * x ** 4 + c[5] * x ** 5;
  return (totalKg * 600) / denom;
}

/** DOTS score (kg). */
export function dotsScore(bodyWeightKg: number, totalKg: number, gender: string) {
  const c = gender === "female"
    ? [-0.0000010706, 0.0005158568, -0.1126655495, 13.6175032, -57.96288]
    : [-0.000001093, 0.0007391293, -0.1918759221, 24.0900756, -307.75076];
  const x = Math.min(Math.max(bodyWeightKg, 40), 210);
  const denom = c[0] * x ** 4 + c[1] * x ** 3 + c[2] * x ** 2 + c[3] * x + c[4];
  return (totalKg * 500) / denom;
}

export function heartRateZones(age: number, restingHr?: number) {
  const maxHr = 220 - age;
  const zones = [
    { zone: "Z1", label: "Recovery", lo: 0.5, hi: 0.6 },
    { zone: "Z2", label: "Aerobic", lo: 0.6, hi: 0.7 },
    { zone: "Z3", label: "Tempo", lo: 0.7, hi: 0.8 },
    { zone: "Z4", label: "Threshold", lo: 0.8, hi: 0.9 },
    { zone: "Z5", label: "Max Effort", lo: 0.9, hi: 1.0 },
  ];
  return {
    maxHr,
    method: restingHr ? "karvonen" : "percent_max",
    zones: zones.map((z) => {
      const lo = restingHr ? Math.round((maxHr - restingHr) * z.lo + restingHr) : Math.round(maxHr * z.lo);
      const hi = restingHr ? Math.round((maxHr - restingHr) * z.hi + restingHr) : Math.round(maxHr * z.hi);
      return { ...z, from: lo, to: hi };
    }),
  };
}

/** Pace from distance + time. */
export function pace(distance: number, seconds: number, unit: "mi" | "km") {
  const paceSec = seconds / distance;
  const speed = distance / (seconds / 3600);
  const races = unit === "mi"
    ? [{ name: "5K", d: 3.107 }, { name: "10K", d: 6.214 }, { name: "Half", d: 13.109 }, { name: "Marathon", d: 26.219 }]
    : [{ name: "5K", d: 5 }, { name: "10K", d: 10 }, { name: "Half", d: 21.097 }, { name: "Marathon", d: 42.195 }];
  return {
    paceSecondsPerUnit: paceSec,
    speedPerHour: speed,
    estimatedRaces: races.map((r) => ({ name: r.name, seconds: Math.round(paceSec * r.d) })),
  };
}

// MET-based calorie burn fallback.
const MET_BY_TYPE: Record<string, number> = {
  reps: 5.0,       // calisthenics, moderate
  strength: 5.0,
  time: 4.0,
  distance: 3.5,   // walking, brisk-ish
  cardio: 7.0,
  custom: 4.0,
};

export function caloriesBurned(exerciseType: string, durationSeconds: number, weightKg: number) {
  const met = MET_BY_TYPE[exerciseType] ?? 4.0;
  return (met * 3.5 * weightKg) / 200 * (durationSeconds / 60);
}

/** Estimate duration for rep work when only reps are logged (~3s per rep). */
export function estimateRepDuration(reps: number) {
  return reps * 3;
}

export function kgToLb(kg: number) { return kg * 2.20462; }
export function lbToKg(lb: number) { return lb / 2.20462; }
export function cmToFtIn(cm: number) {
  const totalIn = cm / 2.54;
  return { ft: Math.floor(totalIn / 12), in: Math.round(totalIn % 12) };
}
export function fmtTime(totalSeconds: number) {
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
}
