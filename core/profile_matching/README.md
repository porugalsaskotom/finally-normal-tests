# Profile matching

This module compares profiles that have already been calculated and normalized. It does not process answers, calculate test scores, or normalize raw values.

## Algorithm

The initial matching method is Euclidean distance. Every selected dimension has equal weight.

For user profile `U`, candidate profile `C`, and `n` dimensions:

```text
D(U, C) = sqrt(sum((U[i] - C[i])^2))
```

The maximum possible distance in an n-dimensional unit cube is `sqrt(n)`. The normalized similarity score is:

```text
similarity = 1 - D / sqrt(n)
```

The returned similarity is between 0 and 1:

- `1` means the compared profiles are identical on the selected dimensions
- `0` means they are maximally far apart on those dimensions

Similarity is a mathematical measure of profile proximity, **not a probability, percentile, or confidence score**.

## API

```js
const dimensions = [
  "sociability",
  "assertiveness",
  "energy_level"
];

const matches = FinallyNormalTests.ProfileMatching.matchProfiles(
  userProfile,
  characterProfiles,
  dimensions
);
```

Each candidate is a profile record with an `id`, optional `name`, and a `scores` object. This matches the shape used by the current `character_profiles/*.json` files.

The result is sorted by descending similarity (ascending distance). Original candidate order is preserved for exact ties:

```js
[
  {
    id: "finn",
    name: "финн",
    distance: 0.12,
    similarity: 0.93
  }
]
```

The numbers above are illustrative only.

## Validation and compatibility

- The user profile must follow the normalized profile schema from `core/scoring/profile_schema.json`
- The candidate list must be an array with unique, non-empty IDs
- Every candidate must contain exactly the requested dimension IDs
- Every score must be a finite number in the inclusive 0-1 range
- The dimensions list must be non-empty and contain no duplicates
- Missing dimensions are errors; they are never treated as zero

The module can verify matching dimension IDs and numeric ranges. It cannot determine whether two differently named dimensions mean the same thing. The caller is responsible for selecting a semantically comparable set of dimensions.

Do not compare a BFI-2-S aspect profile with unrelated constructs merely because both use 0-1 values. If a candidate set uses another construct, use a separate matching set or define and document a defensible mapping first.

## Current limitations

The first implementation deliberately has no weights, missing-value imputation, alternate distance metrics, or automatic dimension mapping. All selected dimensions contribute equally. Large differences contribute more because the differences are squared before summation.
