(function (root) {
  "use strict";

  const ScoringAdapter = root.FinallyNormalTests?.Scoring?.ScoringAdapter;
  if (typeof ScoringAdapter !== "function") {
    throw new Error("Adventure Time adapter requires the shared scoring core");
  }

  class AdventureTimeScoringAdapter extends ScoringAdapter {
    constructor() {
      super({ id: "adventure_time_bfi_2_s", version: "1.0.0" });
    }

    calculate(answers, context) {
      const questions = context.questions;
      const dimensions = context.dimensions;

      if (!Array.isArray(answers) || !Array.isArray(questions) || answers.length !== questions.length) {
        throw new TypeError("answers must match the active Adventure Time questions");
      }
      if (!Array.isArray(dimensions) || dimensions.length !== 15) {
        throw new TypeError("Adventure Time matching requires all 15 BFI-2-S aspects");
      }

      const rawScores = Object.fromEntries(dimensions.map(id => [id, 0]));
      const itemCounts = Object.fromEntries(dimensions.map(id => [id, 0]));

      questions.forEach((question, index) => {
        const aspectId = question.aspect;
        if (!Object.prototype.hasOwnProperty.call(rawScores, aspectId)) {
          throw new TypeError("question has an unknown BFI-2-S aspect: " + aspectId);
        }

        const selection = answers[index];
        const selectedIndices = Array.isArray(selection) ? selection : [selection];
        if (selectedIndices.length !== 1 || !Number.isInteger(selectedIndices[0])) {
          throw new TypeError("each BFI-2-S question must have exactly one selected answer");
        }

        const answer = question.answers?.[selectedIndices[0]];
        const score = answer?.scores?.[aspectId];
        if (!Number.isFinite(score)) {
          throw new TypeError("selected answer has no numeric score for aspect: " + aspectId);
        }

        // Reverse-keyed items are already encoded in test.json answer scores.
        rawScores[aspectId] += score;
        itemCounts[aspectId] += 1;
      });

      dimensions.forEach(id => {
        if (itemCounts[id] !== 2) {
          throw new Error("profile matching requires both questions for aspect: " + id);
        }
      });

      return rawScores;
    }
  }

  root.FinallyNormalTests = root.FinallyNormalTests || {};
  root.FinallyNormalTests.AdventureTime = root.FinallyNormalTests.AdventureTime || {};
  root.FinallyNormalTests.AdventureTime.AdventureTimeScoringAdapter = AdventureTimeScoringAdapter;
})(typeof window !== "undefined" ? window : globalThis);
