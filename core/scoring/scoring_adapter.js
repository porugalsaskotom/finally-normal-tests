(function (root, factory) {
  const api = factory(root);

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
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  function assertAdapter(adapter) {
    if (!adapter || typeof adapter !== "object") {
      throw new TypeError("scoring adapter must be an object");
    }
    if (typeof adapter.id !== "string" || adapter.id.trim() === "") {
      throw new TypeError("scoring adapter must have a non-empty id");
    }
    if (typeof adapter.version !== "string" || adapter.version.trim() === "") {
      throw new TypeError("scoring adapter must have a non-empty version");
    }
    if (typeof adapter.calculate !== "function") {
      throw new TypeError("scoring adapter must implement calculate()");
    }
    if (typeof adapter.getProfile !== "function") {
      throw new TypeError("scoring adapter must implement getProfile()");
    }
    return adapter;
  }

  class ScoringAdapter {
    constructor(options) {
      const config = options || {};
      if (typeof config.id !== "string" || config.id.trim() === "") {
        throw new TypeError("ScoringAdapter requires a non-empty id");
      }

      this.id = config.id;
      this.version = config.version === undefined ? "1.0.0" : config.version;

      if (typeof this.version !== "string" || this.version.trim() === "") {
        throw new TypeError("adapter version must be a non-empty string");
      }
    }

    calculate() {
      throw new Error("calculate() must be implemented by the test-specific adapter");
    }

    getProfile(answers, normalization, context) {
      assertAdapter(this);

      const scoring = getScoringApi();
      const rawScores = this.calculate(answers, context || {});
      return scoring.normalizeProfile(rawScores, normalization);
    }
  }

  function getScoringApi() {
    if (typeof module === "object" && module.exports) {
      return require("./normalization.js");
    }
    const api = root && root.FinallyNormalTests && root.FinallyNormalTests.Scoring;
    if (!api || typeof api.normalizeProfile !== "function") {
      throw new Error(
        "Load core/scoring/normalization.js before using ScoringAdapter.getProfile()"
      );
    }
    return api;
  }

  return {
    ScoringAdapter,
    assertAdapter
  };
});
