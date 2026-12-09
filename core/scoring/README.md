# Scoring

The scoring module defines the optional adapter contract for multidimensional tests and the shared conversion of raw scores to the canonical 0-1 range.

## Responsibilities

- A test-specific adapter calculates raw scores from the user's answers
- The test's normalization configuration defines the raw range and direction for each dimension
- The core normalizes the scores and returns a validated profile
- The core rejects missing, unexpected, non-numeric, or out-of-range values instead of silently replacing or clamping them

The adapter does not need to implement its own normalization algorithm.

## Adapter contract

A scoring adapter extends `ScoringAdapter` and implements one required method:

```js
class MyTestAdapter extends FinallyNormalTests.Scoring.ScoringAdapter {
  constructor() {
    super({ id: "my_test_scoring", version: "1.0.0" });
  }

  calculate(answers, context = {}) {
    // Return one raw numeric score for every configured dimension.
    return {
      sociability: 7,
      curiosity: 4
    };
  }
}
```

Contract:

- `id`: stable adapter identifier
- `version`: adapter version, defaulting to `1.0.0`
- `calculate(answers, context)`: pure test-specific calculation; returns a plain object keyed by dimension ID
- `getProfile(answers, normalization, context)`: inherited method; calls `calculate`, normalizes the raw scores, and returns the canonical profile

The core does not prescribe the shape of `answers`. The adapter receives the answer data selected by the application and interprets it according to its test's question format. The optional `context` argument can carry read-only test configuration or other calculation context. Adapters should not read or mutate application globals.

`calculate()` must return raw values, not already-normalized values. Do not normalize the same scores twice.

## Normalization configuration

The normalization map is specific to a test and must contain one entry for every dimension returned by the adapter:

```json
{
  "method": "min_max",
  "dimensions": {
    "sociability": {
      "source_min": 2,
      "source_max": 10,
      "reverse": false
    },
    "anxiety": {
      "source_min": 1,
      "source_max": 5,
      "reverse": true
    }
  }
}
```

For each dimension:

```text
normalized = (raw_score - source_min) / (source_max - source_min)
```

When `reverse` is true:

```text
normalized = 1 - normalized
```

The source range must be finite and `source_max` must be greater than `source_min`. Raw values must be finite and inside the configured range. Out-of-range values are errors; the core does not clamp them.

Reverse-keyed questionnaire items should normally be reverse-coded during the test-specific calculation. Set the dimension-level `reverse` flag only when the *whole resulting dimension* needs its direction inverted. Do not reverse the same scores twice.

## Returned profile

`getProfile()` returns:

```json
{
  "schema_version": 1,
  "score_range": {
    "min": 0,
    "max": 1
  },
  "scores": {
    "sociability": 0.625,
    "anxiety": 0.75
  }
}
```

The profile schema is defined in `profile_schema.json`. Scores retain floating-point precision; display rounding belongs in the presentation layer, not in the matching input.

The value 0 is the lower endpoint of the configured scale and 1 is its upper endpoint. Neither value means a population percentile or a percentage of a trait.

## BFI-2-S example

In the current Adventure Time test, each aspect has two item scores from 1 to 5. If the adapter sums the two already-keyed item scores, the raw range is 2-10:

```text
normalized = (raw_score - 2) / 8
```

This is equivalent to first averaging the two items and then applying `(mean - 1) / 4`. Reverse coding already represented in answer scores must not be applied again.

## Validation

The core checks that:

- adapter IDs and versions are non-empty strings
- every configured dimension has exactly one raw score
- there are no unexpected raw-score dimensions
- source bounds and raw scores are finite numbers
- each raw score is within its declared source range
- normalized profile scores are finite numbers in the inclusive 0-1 range
- profile dimension IDs match the expected dimension set when one is supplied

Missing values are errors. They are never interpreted as zero.

## API

With the browser scripts loaded:

- `FinallyNormalTests.Scoring.ScoringAdapter`
- `FinallyNormalTests.Scoring.normalizeProfile(rawScores, normalization)`
- `FinallyNormalTests.Scoring.validateProfile(profile, expectedDimensions)`
- `FinallyNormalTests.Scoring.assertAdapter(adapter)`

The same API is exported by `require("./normalization.js")` and `require("./scoring_adapter.js")` in Node.js.
