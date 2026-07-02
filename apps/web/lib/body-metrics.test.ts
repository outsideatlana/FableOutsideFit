import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bodyAdiposityIndex, navyBodyFat, waistToHeightRatio, waistToHipRatio } from "./body-metrics";

describe("body metrics", () => {
  it("requires male US Navy height, neck, and waist", () => {
    const result = navyBodyFat({ gender: "male", heightCm: 180, neckCm: 40 });
    assert.deepEqual(result, { ok: false, error: "Height, neck, and waist are required for the male US Navy formula." });
  });

  it("calculates a stable male US Navy estimate", () => {
    const result = navyBodyFat({ gender: "male", heightCm: 180, neckCm: 40, waistCm: 90 });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(Math.round(result.bodyFatPct * 10) / 10, 18.5);
  });

  it("requires female US Navy hips", () => {
    const result = navyBodyFat({ gender: "female", heightCm: 165, neckCm: 32, waistCm: 75 });
    assert.deepEqual(result, { ok: false, error: "Height, neck, waist, and hips are required for the female US Navy formula." });
  });

  it("calculates ratios only with complete positive inputs", () => {
    assert.equal(waistToHeightRatio(82, 180), 0.456);
    assert.equal(waistToHipRatio(75, 100), 0.75);
    assert.equal(bodyAdiposityIndex(100, 165), 29.2);
    assert.equal(waistToHeightRatio(0, 180), null);
  });
});
