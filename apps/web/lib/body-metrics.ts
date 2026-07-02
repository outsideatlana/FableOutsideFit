export type BodyMetricGender = "male" | "female";

export interface NavyBodyFatInput {
  gender: BodyMetricGender;
  heightCm?: number | null;
  neckCm?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
}

export type BodyFatCalculation =
  | { ok: true; formula: "us_navy"; bodyFatPct: number; requiredMeasurements: string[] }
  | { ok: false; error: string };

const cmToIn = (cm: number) => cm / 2.54;
const round1 = (n: number) => Math.round(n * 10) / 10;
const round3 = (n: number) => Math.round(n * 1000) / 1000;
const positive = (n?: number | null) => typeof n === "number" && Number.isFinite(n) && n > 0;

export function navyBodyFat(input: NavyBodyFatInput): BodyFatCalculation {
  if (input.gender === "female") {
    if (!positive(input.heightCm) || !positive(input.neckCm) || !positive(input.waistCm) || !positive(input.hipsCm)) {
      return { ok: false, error: "Height, neck, waist, and hips are required for the female US Navy formula." };
    }
    const height = cmToIn(input.heightCm!);
    const neck = cmToIn(input.neckCm!);
    const waist = cmToIn(input.waistCm!);
    const hips = cmToIn(input.hipsCm!);
    const bodyFatPct = 163.205 * Math.log10(waist + hips - neck) - 97.684 * Math.log10(height) - 78.387;
    return { ok: true, formula: "us_navy", bodyFatPct: round1(bodyFatPct), requiredMeasurements: ["height", "neck", "waist", "hips"] };
  }

  if (!positive(input.heightCm) || !positive(input.neckCm) || !positive(input.waistCm)) {
    return { ok: false, error: "Height, neck, and waist are required for the male US Navy formula." };
  }
  const height = cmToIn(input.heightCm!);
  const neck = cmToIn(input.neckCm!);
  const waist = cmToIn(input.waistCm!);
  const bodyFatPct = 86.01 * Math.log10(waist - neck) - 70.041 * Math.log10(height) + 36.76;
  return { ok: true, formula: "us_navy", bodyFatPct: round1(bodyFatPct), requiredMeasurements: ["height", "neck", "waist"] };
}

export function waistToHeightRatio(waistCm: number, heightCm: number) {
  return positive(waistCm) && positive(heightCm) ? round3(waistCm / heightCm) : null;
}

export function waistToHipRatio(waistCm: number, hipsCm: number) {
  return positive(waistCm) && positive(hipsCm) ? round3(waistCm / hipsCm) : null;
}

export function bodyAdiposityIndex(hipsCm: number, heightCm: number) {
  if (!positive(hipsCm) || !positive(heightCm)) return null;
  const heightM = heightCm / 100;
  return round1(hipsCm / Math.pow(heightM, 1.5) - 18);
}
