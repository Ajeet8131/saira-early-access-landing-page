/**
 * SAIRA – Early access form: validation + UI states.
 * Talks to the backend only through window.SairaAPI.submitInterest (see api/submitInterest.js).
 */
(function () {
  "use strict";

  var form = document.getElementById("interest-form");
  if (!form) return;

  var api = window.SairaAPI;
  var submitBtn = document.getElementById("submit-btn");
  var btnLabel = submitBtn.querySelector(".btn-label");
  var errorSummary = document.getElementById("error-summary");
  var submitError = document.getElementById("submit-error");
  var statusEl = document.getElementById("submit-status");
  var successEl = document.getElementById("form-success");
  var mockBadge = document.getElementById("mock-badge");

  if (api && api.isMock && mockBadge) mockBadge.hidden = false;

  var CONSENT_VERSION = "2026-12-early-access-v1"; // bump when consent wording changes
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /**
   * Validation rules. Each returns an error message, or "" when valid.
   * `focus` is the element to move focus to from the error summary.
   */
  var rules = {
    fullName: {
      focus: function () { return form.fullName; },
      check: function () {
        var v = form.fullName.value.trim();
        if (!v) return "Please enter your full name.";
        if (v.length < 2) return "Your name looks too short.";
        if (!/^[\p{L}\p{M}][\p{L}\p{M} .'\-]*$/u.test(v)) return "Please use letters only (spaces, dots, apostrophes and hyphens are fine).";
        return "";
      }
    },
    email: {
      focus: function () { return form.email; },
      check: function () {
        var v = form.email.value.trim();
        if (!v) return "Please enter your email address.";
        if (!EMAIL_RE.test(v)) return "Please enter a valid email address, like name@example.com.";
        return "";
      }
    },
    city: {
      focus: function () { return form.city; },
      check: function () { return form.city.value ? "" : "Please select your city."; }
    },
    lookingFor: {
      focus: function () { return form.querySelector('input[name="lookingFor"]'); },
      check: function () { return form.querySelector('input[name="lookingFor"]:checked') ? "" : "Please choose what you're looking for."; }
    },
    ageConfirmed: {
      focus: function () { return form.ageConfirmed; },
      check: function () { return form.ageConfirmed.checked ? "" : "SAIRA is only for adults. Please confirm you are 21 or older."; }
    },
    consent: {
      focus: function () { return form.consent; },
      check: function () { return form.consent.checked ? "" : "Please agree so we can send you early-access updates."; }
    }
  };

  var touched = {};

  function fieldWrap(name) {
    var errorEl = document.getElementById(name + "-error");
    return errorEl ? errorEl.closest(".field") : null;
  }

  function setFieldState(name, message) {
    var errorEl = document.getElementById(name + "-error");
    var wrap = fieldWrap(name);
    if (!errorEl || !wrap) return;
    errorEl.textContent = message;
    wrap.classList.toggle("has-error", !!message);

    // Mark the actual controls invalid for assistive tech
    var controls = name === "lookingFor"
      ? form.querySelectorAll('input[name="lookingFor"]')
      : [form[name]];
    Array.prototype.forEach.call(controls, function (c) {
      if (message) c.setAttribute("aria-invalid", "true");
      else c.removeAttribute("aria-invalid");
    });
  }

  function validateField(name) {
    var msg = rules[name].check();
    setFieldState(name, msg);
    return msg;
  }

  function validateAll() {
    var errors = [];
    Object.keys(rules).forEach(function (name) {
      var msg = validateField(name);
      if (msg) errors.push({ name: name, message: msg });
    });
    return errors;
  }

  function showErrorSummary(errors) {
    if (!errors.length) {
      errorSummary.hidden = true;
      errorSummary.innerHTML = "";
      return;
    }
    var title = errors.length === 1 ? "Please fix 1 thing before submitting:" : "Please fix " + errors.length + " things before submitting:";
    var html = "<strong>" + title + "</strong><ul>";
    errors.forEach(function (e) {
      html += '<li><a href="#" data-field="' + e.name + '">' + e.message + "</a></li>";
    });
    errorSummary.innerHTML = html + "</ul>";
    errorSummary.hidden = false;
  }

  errorSummary.addEventListener("click", function (e) {
    var link = e.target.closest("a[data-field]");
    if (!link) return;
    e.preventDefault();
    var el = rules[link.getAttribute("data-field")].focus();
    if (el) {
      el.focus();
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  });

  // Validate on blur (after first interaction) and re-validate live once an error is shown.
  ["fullName", "email", "city"].forEach(function (name) {
    var el = form[name];
    el.addEventListener("blur", function () {
      if (el.value.trim() !== "" || touched[name]) { touched[name] = true; validateField(name); }
    });
    el.addEventListener("input", function () {
      if (fieldWrap(name).classList.contains("has-error")) validateField(name);
    });
  });
  form.city.addEventListener("change", function () { touched.city = true; validateField("city"); });
  form.addEventListener("change", function (e) {
    var n = e.target.name;
    if (n === "lookingFor" || n === "ageConfirmed" || n === "consent") validateField(n);
  });

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.classList.toggle("is-loading", isLoading);
    submitBtn.setAttribute("aria-busy", String(isLoading));
    btnLabel.textContent = isLoading ? "Submitting…" : "Submit My Interest";
    statusEl.textContent = isLoading ? "Submitting your interest, please wait." : "";
  }

  /** Optional campaign attribution taken from the URL the visitor arrived on (e.g. Instagram ad UTMs). */
  function getAttribution() {
    var out = {};
    try {
      var params = new URLSearchParams(window.location.search);
      ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
        var v = params.get(k);
        if (v) out[k] = v.slice(0, 100);
      });
    } catch (e) { /* older browsers: skip */ }
    return out;
  }

  function buildPayload() {
    var interest = form.querySelector('input[name="interestLevel"]:checked');
    return {
      fullName: form.fullName.value.trim().replace(/\s+/g, " "),
      email: form.email.value.trim().toLowerCase(),
      city: form.city.value,
      lookingFor: form.querySelector('input[name="lookingFor"]:checked').value,
      interestLevel: interest ? interest.value : null,
      ageConfirmed21Plus: form.ageConfirmed.checked,
      consent: {
        given: form.consent.checked,
        version: CONSENT_VERSION,
        text: document.getElementById("consent-text").textContent.replace(/\s*\*\s*$/, "").trim()
      },
      attribution: getAttribution(),
      submittedAt: new Date().toISOString()
    };
  }

  var inFlight = false;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (inFlight) return;

    submitError.hidden = true;
    var errors = validateAll();
    showErrorSummary(errors);
    if (errors.length) {
      errorSummary.focus();
      return;
    }

    // Honeypot filled → silently pretend success (don't tip off bots).
    if (form.website.value) {
      showSuccess();
      return;
    }

    if (!api || typeof api.submitInterest !== "function") {
      submitError.textContent = "Submission is not available right now. Please try again later.";
      submitError.hidden = false;
      return;
    }

    inFlight = true;
    setLoading(true);

    api.submitInterest(buildPayload())
      .then(function () {
        showSuccess();
      })
      .catch(function (err) {
        submitError.textContent = (err && err.message) || "Something went wrong. Please try again.";
        submitError.hidden = false;
        setLoading(false);
        submitBtn.focus();
      })
      .finally(function () {
        inFlight = false;
      });
  });

  function showSuccess() {
    form.hidden = true;
    successEl.hidden = false;
    successEl.focus();
    successEl.scrollIntoView({ block: "center", behavior: "smooth" });
    document.dispatchEvent(new CustomEvent("saira:submitted"));
  }
})();
