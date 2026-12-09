(function () {
  window.FinallyNormalTests = window.FinallyNormalTests || {};

  const VERSION = 1;
  const PARAMETER = "share";

  function encodeBase64Url(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decodeBase64Url(value) {
    if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("invalid share link encoding");
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64 + "=".repeat((4 - base64.length % 4) % 4));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function createUrl(testId, data) {
    if (typeof testId !== "string" || !testId) throw new TypeError("test id is required");
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new TypeError("share data must be an object");
    }
    const payload = { version: VERSION, test_id: testId, data };
    const encoded = encodeBase64Url(JSON.stringify(payload));
    const url = new URL(window.location.href);
    url.searchParams.set(PARAMETER, encoded);
    url.hash = "";
    return url.href;
  }

  function readFromUrl() {
    const encoded = new URL(window.location.href).searchParams.get(PARAMETER);
    if (!encoded) return null;
    const payload = JSON.parse(decodeBase64Url(encoded));
    if (!payload || payload.version !== VERSION ||
        typeof payload.test_id !== "string" ||
        !payload.data || typeof payload.data !== "object" || Array.isArray(payload.data)) {
      throw new Error("unsupported or invalid shared result");
    }
    return payload;
  }

  window.FinallyNormalTests.ResultSharing = {
    version: VERSION,
    createUrl,
    readFromUrl
  };
})();
