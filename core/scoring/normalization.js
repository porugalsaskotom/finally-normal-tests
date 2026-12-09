(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  if (root) {
    root.FinallyNormalTests = root.FinallyNormalTests || {};
    root.FinallyNormalTests.Scoring = Object.assign(
      root.FinallyNormalTests.Scoring || {},
      api
    );
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PROFILE_SCHEMA_VERSION = 1;
  const DIMENSION_ID_PATTERN = /^[a-z][a-z0-9_]*$/;

  function isPlainObject(value) {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function assertPlainObject(value, label) {
    if (!isPlainObject(value)) {
      throw new TypeError(label + " must be a plain object");
    }
  }

  function getKeys(value) {
    return Object.keys(value).sort();
  }

  function assertSameKeys(actual, expected, label) {
    const actualKeys = getKeys(actual);
    const expectedKeys = [...expected].sort();

    if (
      actualKeys.length !== expectedKeys.length ||
      actualKeys.some((key, index) => key !== expectedKeys[index])
    ) {
      const missing = expectedKeys.filter(key => !actualKeys.includes(key));
      const unexpected = actualKeys.filter(key => !expectedKeys.includes(key));
      throw new TypeError(
        label + " dimension mismatch; missing: [" + missing.join(", ") +
        "], unexpected: [" + unexpected.join(", ") + "]"
      );
    }
  }

  function validateDimensionIds(dimensions) {
    if (!Array.isArray(dimensions) || dimensions.length === 0) {
      throw new TypeError("expectedDimensions must be a non-empty array");
    }

    const seen = new Set();
    dimensions.forEach(id => {
      if (typeof id !== "string" || !DIMENSION_ID_PATTERN.test(id)) {
        throw new TypeError("dimension IDs must use lowercase snake_case: " + id);
      }
      if (seen.has(id)) {
        throw new TypeError("duplicate dimension ID: " + id);
      }
      seen.add(id);
    });

    return dimensions;
  }

  function normalizeProfile(rawScores, normalization) {
    assertPlainObject(rawScores, "rawScores");
    assertPlainObject(normalization, "normalization");
    if (normalization.method !== "min_max") {
      throw new TypeError('normalization.method must be "min_max"');
    }
    assertPlainObject(normalization.dimensions, "normalization.dimensions");

    const dimensionIds = validateDimensionIds(Object.keys(normalization.dimensions));
    assertSameKeys(rawScores, dimensionIds, "rawScores");

    const scores = {};

    dimensionIds.forEach(id => {
      const rule = normalization.dimensions[id];
      assertPlainObject(rule, 'normalization.dimensions["' + id + '"]');

      const min = rule.source_min;
      const max = rule.source_max;
      const raw = rawScores[id];

      if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
        throw new TypeError("invalid source range for dimension: " + id);
      }
      if (rule.reverse !== undefined && typeof rule.reverse !== "boolean") {
        throw new TypeError("reverse must be a boolean for dimension: " + id);
      }
      if (!Number.isFinite(raw)) {
        throw new TypeError("raw score must be a finite number for dimension: " + id);
      }
      if (raw < min || raw > max) {
        throw new RangeError(
          "raw score for dimension " + id + " is outside [" + min + ", " + max + "]"
        );
      }

      let normalized = (raw - min) / (max - min);
      if (rule.reverse === true) normalized = 1 - normalized;
      scores[id] = normalized;
    });

    return {
      schema_version: PROFILE_SCHEMA_VERSION,
      score_range: { min: 0, max: 1 },
      scores
    };
  }

  function validateProfile(profile, expectedDimensions) {
    assertPlainObject(profile, "profile");
    if (profile.schema_version !== PROFILE_SCHEMA_VERSION) {
      throw new TypeError("unsupported profile schema_version");
    }
    assertPlainObject(profile.score_range, "profile.score_range");
    if (profile.score_range.min !== 0 || profile.score_range.max !== 1) {
      throw new TypeError("profile.score_range must be exactly 0-1");
    }
    assertPlainObject(profile.scores, "profile.scores");

    const dimensionIds = validateDimensionIds(
      expectedDimensions === undefined ? Object.keys(profile.scores) : expectedDimensions
    );
    assertSameKeys(profile.scores, dimensionIds, "profile.scores");

    dimensionIds.forEach(id => {
      const score = profile.scores[id];
      if (!Number.isFinite(score) || score < 0 || score > 1) {
        throw new RangeError("profile score for dimension " + id + " must be between 0 and 1");
      }
    });

    return profile;
  }

  return {
    PROFILE_SCHEMA_VERSION,
    normalizeProfile,
    validateProfile,
    validateDimensionIds
  };
});
