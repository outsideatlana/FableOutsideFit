import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidPublicSlug, sanitizeSlug } from "./public-profile";

describe("public profile helpers", () => {
  it("sanitizes display names into shareable slugs", () => {
    assert.equal(sanitizeSlug(" Alex Johnson!! "), "alex-johnson");
    assert.equal(sanitizeSlug("---Lift   Heavy---"), "lift-heavy");
  });

  it("limits slugs to thirty characters", () => {
    assert.equal(sanitizeSlug("this name is far too long for a profile url"), "this-name-is-far-too-long-for");
  });

  it("validates public profile slug rules", () => {
    assert.equal(isValidPublicSlug("alex-123"), true);
    assert.equal(isValidPublicSlug("ab"), false);
    assert.equal(isValidPublicSlug("-alex"), false);
    assert.equal(isValidPublicSlug("Alex"), false);
  });
});
