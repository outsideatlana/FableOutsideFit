import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeGoals, resolvePrimaryGoal, toggleGoal, validateDisplayName } from "./profile-goals";

describe("profile goals", () => {
  it("rejects empty display names", () => {
    assert.deepEqual(validateDisplayName("   "), { ok: false, error: "Display name is required." });
  });

  it("normalizes duplicate goals and keeps order", () => {
    assert.deepEqual(normalizeGoals(["strength", "mobility", "strength", ""]), ["strength", "mobility"]);
  });

  it("prevents selecting more than four goals", () => {
    const result = toggleGoal(["muscle_gain", "fat_loss", "strength", "endurance"], "mobility");
    assert.deepEqual(result, {
      goals: ["muscle_gain", "fat_loss", "strength", "endurance"],
      error: "You can choose up to 4 goals.",
    });
  });

  it("keeps primary goal inside selected goals", () => {
    assert.equal(resolvePrimaryGoal(["strength", "mobility"], "fat_loss"), "strength");
  });
});
