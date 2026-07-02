import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatStrengthResultType, primaryStrengthResultValue } from "./strength-results";

describe("strength result helpers", () => {
  it("formats saved result types for display", () => {
    assert.equal(formatStrengthResultType("one_rep_max"), "One rep max");
    assert.equal(formatStrengthResultType("heart_rate_zones"), "Heart rate zones");
  });

  it("uses the most relevant primary value for calculator results", () => {
    assert.equal(primaryStrengthResultValue({ average: 285.4 }), "285.4");
    assert.equal(primaryStrengthResultValue({ wilks: 311.25, dots: 299.1 }), "311.3");
    assert.equal(primaryStrengthResultValue({ paceFormatted: "8:15 /mi" }), "8:15 /mi");
    assert.equal(primaryStrengthResultValue({}), "Saved");
  });
});
