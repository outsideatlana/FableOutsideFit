// Nutrition Calculator API — supplemental/fallback BMI only.
// The Workout & Fitness Calculator API is preferred for body metrics.

import { rapidFetch } from "./rapid";
import { cached, TTL } from "./cache";

const HOST = "nutrition-calculator.p.rapidapi.com";
const SERVICE = "nutrition_calculator";

export async function bmiStd(feet: number, inches: number, lbs: number) {
  return cached(SERVICE, "bmi", { feet, inches, lbs }, TTL.calculator, () =>
    rapidFetch<Record<string, unknown>>({
      service: SERVICE,
      host: HOST,
      path: "/api/bmi",
      query: { measurement_units: "std", feet, inches, lbs },
    })
  );
}
