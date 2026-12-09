# result sharing

## overview

The site is static and does not store personal results on a server. A share link contains a compact, URL-safe encoding of the result data. When the link is opened, the browser loads the usual site files, decodes the payload, finds the test by ID, and asks that test's renderer to display the shared result.

The shared payload is data, not HTML. Result text, images, and layout remain in the test files.

## payload format

The core wraps test-specific data in this envelope:

```json
{
  "version": 1,
  "test_id": "example_test",
  "data": {
    "result": "example"
  }
}
```

- `version` identifies the shared-link payload format
- `test_id` identifies the test that owns the data
- `data` is an object defined by that test

The payload is JSON encoded as UTF-8 and Base64URL, then stored in the `share` query parameter. Base64URL is encoding, not encryption: anyone with the link can decode its contents. Do not include private answers or personal information unless the user explicitly intends to share them.

## core API

The core exposes `window.FinallyNormalTests.ResultSharing`:

- `createUrl(testId, data)` returns an absolute share URL
- `readFromUrl()` returns the decoded payload or `null` when no share parameter exists

The core validates the envelope version and required fields. Each test remains responsible for validating its own `data` before rendering.

## registering a test

A test registers its normal renderer and an optional share adapter:

```js
window.FinallyNormalTests.registerResultRenderer(
  "example_test",
  function (outcome, context) {
    return renderNormalResult(outcome, context);
  },
  {
    createShareData(outcome, context) {
      return {
        result: outcome.result.id
      };
    },
    renderSharedResult(data, context) {
      return renderResultFromId(data.result, context);
    }
  }
);
```

- `createShareData` converts the calculated outcome into the smallest useful share-data object
- `renderSharedResult` rebuilds the visible result from that object and the test's local data
- both renderers return an HTML string, following the existing renderer contract
- `context.test` contains the loaded test configuration and its loaded test data
- `context.escapeHtml` escapes text for HTML
- `context.assetUrl(path)` resolves an asset path relative to the test folder

A test without a share adapter does not have enough information to create or render a share link.

## Adventure Time example

The Adventure Time test shares only two profile IDs:

```json
{
  "closest": "finn",
  "farthest": "lumpy_space_princess"
}
```

The shared renderer looks up those IDs in the test's loaded character profiles and uses the same presentation function as the normal result. Character names, images, and layout are not duplicated in the URL.

## compatibility and errors

- Increment the payload `version` if the shared envelope itself changes incompatibly
- Keep test-specific data formats stable where practical; if they change, the renderer can support older shapes explicitly
- Unknown tests, malformed links, unsupported versions, and invalid test-specific data should fail gracefully
- URLs should contain only the data needed to reconstruct the result; very large payloads may exceed practical URL limits
