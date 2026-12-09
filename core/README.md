# Core

The core contains reusable logic that can be shared by tests without making every test use the same scoring method.

## Modules

- `scoring/` defines the scoring-adapter contract, converts raw dimension scores to the canonical 0-1 range, and validates the resulting profile
- `profile_matching/` compares compatible profiles with Euclidean distance and returns a similarity score

## Opt-in design

These modules are **not required for every test**.

Use them when a test calculates a multidimensional profile and needs that profile to be compared with other profiles. A simple quiz that selects one result from a fixed list can continue using its existing scoring and result logic without an adapter.

Each participating test owns its adapter and its normalization configuration:

```text
tests/
  my_profile_test/
    test.json
    scoring/
      my_scoring_adapter.js
    profiles/
      index.json
      profile_one.json
```

The core owns reusable mechanics. A test adapter owns the test-specific interpretation of answers and calculates raw scores. The test configuration describes how each raw dimension is mapped to 0-1. The matching module only compares completed profiles; it does not know how answers were scored.

## Current integration status

This directory is a standalone browser-compatible and CommonJS-compatible library. It does not change the current `app.js` scoring flow automatically. A test should opt in explicitly, and the application integration should load the required core files before that test's adapter is used.

For browser use, load scripts in this order:

1. `core/scoring/normalization.js`
2. `core/scoring/scoring_adapter.js`
3. `core/profile_matching/euclidean.js`
4. the test-specific adapter

The files expose APIs under `window.FinallyNormalTests`. They can also be loaded with `require()` in Node.js.

## Important comparability rule

A shared numeric range does not make different traits equivalent. Matching is valid only when both profiles contain the same dimensions with the same meanings and directions. If a test measures different constructs, define a separate candidate-profile set or an explicitly justified mapping before comparing it with another test.

See the README files in each module for contracts, examples, and limitations.
