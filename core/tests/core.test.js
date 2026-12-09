const test = require("node:test");
const assert = require("node:assert/strict");

const scoring = require("../scoring/normalization.js");
const { ScoringAdapter } = require("../scoring/scoring_adapter.js");
const matching = require("../profile_matching/euclidean.js");

test("normalizes raw scores into the canonical range", () => {
  const profile = scoring.normalizeProfile(
    { sociability: 6, anxiety: 4 },
    {
      method: "min_max",
      dimensions: {
        sociability: { source_min: 2, source_max: 10 },
        anxiety: { source_min: 1, source_max: 5, reverse: true }
      }
    }
  );

  assert.equal(profile.schema_version, 1);
  assert.equal(profile.scores.sociability, 0.5);
  assert.equal(profile.scores.anxiety, 0.25);
  assert.deepEqual(profile.score_range, { min: 0, max: 1 });
});

test("rejects missing, unexpected, and out-of-range raw scores", () => {
  const config = {
    method: "min_max",
    dimensions: { trait_a: { source_min: 0, source_max: 10 } }
  };

  assert.throws(() => scoring.normalizeProfile({}, config), /dimension mismatch/);
  assert.throws(
    () => scoring.normalizeProfile({ trait_a: 2, extra: 1 }, config),
    /dimension mismatch/
  );
  assert.throws(
    () => scoring.normalizeProfile({ trait_a: 11 }, config),
    RangeError
  );
});

test("adapter delegates normalization to the shared core", () => {
  class ExampleAdapter extends ScoringAdapter {
    constructor() {
      super({ id: "example_adapter" });
    }
    calculate() {
      return { trait_a: 5 };
    }
  }

  const adapter = new ExampleAdapter();
  const profile = adapter.getProfile({}, {
    method: "min_max",
    dimensions: { trait_a: { source_min: 0, source_max: 10 } }
  });

  assert.equal(profile.scores.trait_a, 0.5);
});

test("euclidean matching returns normalized similarity and sorts best first", () => {
  const user = {
    schema_version: 1,
    score_range: { min: 0, max: 1 },
    scores: { trait_a: 0, trait_b: 1 }
  };
  const candidates = [
    { id: "far", scores: { trait_a: 1, trait_b: 0 } },
    { id: "close", name: "Close", scores: { trait_a: 0, trait_b: 0.9 } },
    { id: "same", scores: { trait_a: 0, trait_b: 1 } }
  ];

  const results = matching.matchProfiles(user, candidates, ["trait_a", "trait_b"]);

  assert.equal(results[0].id, "same");
  assert.equal(results[0].distance, 0);
  assert.equal(results[0].similarity, 1);
  assert.equal(results[1].id, "close");
  assert.equal(results[2].id, "far");
  assert.equal(results[2].similarity, 0);
});

test("matching rejects profiles with incompatible dimensions", () => {
  const user = {
    schema_version: 1,
    score_range: { min: 0, max: 1 },
    scores: { trait_a: 0.5 }
  };
  assert.throws(
    () => matching.matchProfiles(
      user,
      [{ id: "candidate", scores: { other_trait: 0.5 } }],
      ["trait_a"]
    ),
    /dimension mismatch/
  );
});
