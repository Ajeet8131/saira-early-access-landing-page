/**
 * SAIRA – Interest submission API layer
 * =====================================
 *
 * ⚠️  THIS IS A MOCK. NO DATA IS SENT OR SAVED ANYWHERE. ⚠️
 *
 * The form UI (form.js) only ever calls:
 *
 *     window.SairaAPI.submitInterest(payload) -> Promise<{ ok: true }>
 *
 * and expects it to either RESOLVE (success) or REJECT with an Error whose
 * `message` is safe to show to the user.
 *
 * To connect a real backend:
 *   1. Set MOCK_MODE = false.
 *   2. Set API_ENDPOINT to your endpoint URL.
 *   3. Adjust `realSubmit` if your API expects a different shape/headers.
 * See README.md → "Connecting a real backend" for details.
 */
(function () {
  "use strict";

  /** Flip to `false` once a real endpoint exists. Also hides the "Prototype mode" badge. */
  var MOCK_MODE = true;

  /** TODO: your real endpoint, e.g. "https://api.saira.example/v1/early-access" */
  var API_ENDPOINT = "";

  var REQUEST_TIMEOUT_MS = 15000;

  /* ------------------------------------------------------------------ */
  /* MOCK handler – simulates network latency in the browser only.       */
  /* ------------------------------------------------------------------ */
  function mockSubmit(payload) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        // Testing aid: an email containing "fail" simulates a server error,
        // so you can preview the error state, e.g. fail@test.com
        if (/fail/i.test(payload.email)) {
          reject(new Error("We couldn't submit your interest right now. Please try again in a moment."));
          return;
        }
        // eslint-disable-next-line no-console
        console.info("[SAIRA MOCK] Submission simulated. Nothing was sent or stored.", payload);
        resolve({ ok: true, mock: true });
      }, 1200);
    });
  }

  /* ------------------------------------------------------------------ */
  /* REAL handler – ready to use once API_ENDPOINT is set.               */
  /* ------------------------------------------------------------------ */
  function realSubmit(payload) {
    if (!API_ENDPOINT) {
      return Promise.reject(new Error("Submission is not configured yet. Please try again later."));
    }

    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS) : null;

    return fetch(API_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
      // credentials: "include", // only if your API relies on cookies
    })
      .then(function (res) {
        if (res.ok) return { ok: true };
        if (res.status === 409) {
          // Common convention for "already registered" – treat as success for the user.
          return { ok: true, duplicate: true };
        }
        if (res.status === 422 || res.status === 400) {
          throw new Error("Some details look incorrect. Please check the form and try again.");
        }
        if (res.status === 429) {
          throw new Error("Too many attempts. Please wait a minute and try again.");
        }
        throw new Error("We couldn't submit your interest right now. Please try again in a moment.");
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") {
          throw new Error("The request took too long. Please check your connection and try again.");
        }
        if (err instanceof TypeError) {
          // fetch() network failure
          throw new Error("You seem to be offline. Please check your connection and try again.");
        }
        throw err;
      })
      .finally(function () {
        if (timer) clearTimeout(timer);
      });
  }

  window.SairaAPI = {
    isMock: MOCK_MODE,
    submitInterest: MOCK_MODE ? mockSubmit : realSubmit
  };
})();
