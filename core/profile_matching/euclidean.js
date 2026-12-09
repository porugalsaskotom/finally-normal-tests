(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  if (root) {
    root.FinallyNormalTests = root.FinallyNormalTests || {};
    root.FinallyNormalTests.ProfileMatching = Object.assign(
      root.FinallyNormalTests.ProfileMatching || {},
      api
    );
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DIMENSION_ID_PATTERN = /^[a-z][a-z0-9_]*$/;

  function isPlainObject(value) {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function validateDimensions(dimensions) {
    if (!Array.isArray(dimensions) || dimensions.length === 0) {
      throw new TypeError("dimensions must be a non-empty array");
    }

    const seen = new Set();
    dimensions.forEach(id => {
      if (typeof id !== "string" || !DIMENSION_ID_PATTERN.test(id)) {
        throw new TypeError("dimension IDs must use lowercase snake_case: " + id);
      }
      if (seen.has(id)) throw new TypeError("duplicate dimension ID: " + id);
      seen.add(id);
    });

    return dimensions;
  }

  function validateScores(profile, dimensions, label) {
    if (!isPlainObject(profile) || !isPlainObject(profile.scores)) {
      throw new TypeError(label + ".scores must be a plain object");
    }

    const actual = Object.keys(profile.scores).sort();
    const expected = [...dimensions].sort();
    if (
      actual.length !== expected.length ||
      actual.some((id, index) => id !== expected[index])
    ) {
      const missing = expected.filter(id => !actual.includes(id));
      const unexpected = actual.filter(id => !expected.includes(id));
      throw new TypeError(
        label + " dimension mismatch; missing: [" + missing.join(", ") +
        "], unexpected: [" + unexpected.join(", ") + "]"
      );
    }

    dimensions.forEach(id => {
      const score = profile.scores[id];
      if (!Number.isFinite(score) || score < 0 || score > 1) {
        throw new RangeError(label + " score for " + id + " must be between 0 and 1");
      }
    });
  }

  function euclideanDistance(firstScores, secondScores, dimensions) {
    validateDimensions(dimensions);
    validateScores({ scores: firstScores }, dimensions, "first profile");
    validateScores({ scores: secondScores }, dimensions, "second profile");

    const squaredDistance = dimensions.reduce((sum, id) => {
      const difference = firstScores[id] - secondScores[id];
      return sum + difference * difference;
    }, 0);

    return Math.sqrt(squaredDistance);
  }

  function compareProfiles(userProfile, candidateProfile, dimensions) {
    validateDimensions(dimensions);

    if (
      !isPlainObject(userProfile) ||
      userProfile.schema_version !== 1 ||
      !isPlainObject(userProfile.score_range) ||
      userProfile.score_range.min !== 0 ||
      userProfile.score_range.max !== 1
    ) {
      throw new TypeError("userProfile must be a normalized profile with schema_version 1");
    }
    validateScores(userProfile, dimensions, "userProfile");

    if (!isPlainObject(candidateProfile)) {
      throw new TypeError("candidate profile must be a plain object");
    }
    validateScores(candidateProfile, dimensions, "candidateProfile");

    const distance = euclideanDistance(
      userProfile.scores,
      candidateProfile.scores,
      dimensions
    );
    const maximumDistance = Math.sqrt(dimensions.length);
    const similarity = Math.max(0, Math.min(1, 1 - distance / maximumDistance));

    return { distance, similarity };
  }

  function matchProfiles(userProfile, candidates, dimensions) {
    validateDimensions(dimensions);
    if (!Array.isArray(candidates)) {
      throw new TypeError("candidates must be an array");
    }

    const seenIds = new Set();
    const matches = candidates.map((candidate, index) => {
      if (!isPlainObject(candidate)) {
        throw new TypeError("candidate at index " + index + " must be a plain object");
      }
      if (typeof candidate.id !== "string" || candidate.id.trim() === "") {
        throw new TypeError("candidate at index " + index + " must have a non-empty id");
      }
      if (seenIds.has(candidate.id)) {
        throw new TypeError("duplicate candidate id: " + candidate.id);
      }
      seenIds.add(candidate.id);

      const comparison = compareProfiles(userProfile, candidate, dimensions);
      const result = {
        id: candidate.id,
        distance: comparison.distance,
        similarity: comparison.similarity
      };
      if (typeof candidate.name === "string") result.name = candidate.name;
      return { result, index };
    });

    matches.sort((a, b) =>
      (b.result.similarity - a.result.similarity) || (a.index - b.index)
    );

    return matches.map(item => item.result);
  }

  return {
    euclideanDistance,
    compareProfiles,
    matchProfiles
  };
});
