# SAIRA – Early Access Landing Page

A standalone, mobile-first landing page for collecting **interest registrations** (not account sign-ups) from Instagram ad traffic.

- Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.
- No third-party scripts, analytics, trackers or external font requests.
- The page is about 85 KB before compression (HTML, CSS, JS and the 18 KB display font). The social share image is only fetched by link previews.

> ⚠️ **The form is NOT connected to a backend.** Submissions are simulated in the browser by a clearly labelled mock handler, and nothing is sent or stored. The page shows a yellow **"Prototype mode"** notice under the submit button for as long as the mock is active.

---

## Run locally

The page works when you open `index.html` directly, but serve it over HTTP so the self-hosted font loads (browsers block fonts on `file://`).

```bash
cd saira-early-access-landing-page
python3 -m http.server 8080
```

Then open http://localhost:8080. Any static server works, for example `npx serve .`.

### Testing the form states

| What to do | What you'll see |
|---|---|
| Submit an empty form | Error summary (focused for screen readers) plus inline errors on each field |
| Use an email containing `fail` (e.g. `fail@test.com`) | Simulated server error, then the button re-enables for a retry |
| Use any other valid email | About 1.2 s loading state, then the success message. The payload is logged to the console with `[SAIRA MOCK]` |

---

## Project structure

```
saira-early-access-landing-page/
├── index.html                    # The page: SEO + Open Graph meta, all 8 sections
├── privacy.html                  # PLACEHOLDER: replace with your reviewed Privacy Notice
├── terms.html                    # PLACEHOLDER: replace with your Terms
└── assets/
    ├── css/styles.css            # Mobile-first styles, design tokens at the top (:root)
    ├── js/
    │   ├── api/submitInterest.js # ← The ONLY file to change for backend integration (mock + real fetch)
    │   ├── form.js               # Validation, accessibility, loading/error/success states
    │   └── main.js               # Sticky mobile CTA, scroll reveal, header border
    ├── fonts/                    # Fraunces 600 (SIL Open Font License, see FRAUNCES-OFL.txt)
    └── img/
        ├── favicon.svg
        └── og-image.png          # 1200×630 social share image
```

Sections in `index.html`: 1 Hero · 2 The Problem · 3 Introducing SAIRA · 4 How It Works · 5 Why SAIRA · 6 Pricing · 7 Early Access form (`#early-access`) · 8 Footer.

---

## Connecting a real backend

The UI calls exactly one function, `window.SairaAPI.submitInterest(payload)`, which must return a Promise:

- **resolve** → the success message is shown
- **reject with an `Error`** → `error.message` is shown to the user, and they can retry

### Steps

1. Open `assets/js/api/submitInterest.js`.
2. Set `MOCK_MODE = false`. This also hides the "Prototype mode" notice.
3. Set `API_ENDPOINT` to your URL, e.g. `"https://api.yourdomain.com/v1/early-access"`.
4. Check that `realSubmit()` matches your API. By default it sends `POST` with a JSON body and:
   - treats `2xx` as success,
   - treats `409 Conflict` (already registered) as success, so you don't reveal whether an email exists,
   - shows friendly messages for `400/422`, `429`, timeouts (15 s) and network failures.

If you use a form service or a serverless function instead, replace the body of `realSubmit()`. Nothing else needs to change.

### Payload sent to your API

```json
{
  "fullName": "Priya Sharma",
  "email": "priya@example.com",
  "city": "Noida",
  "lookingFor": "friendship",
  "interestLevel": "maybe",
  "ageConfirmed21Plus": true,
  "consent": {
    "given": true,
    "version": "2026-12-early-access-v1",
    "text": "I agree to receive updates about SAIRA's early access and understand how ..."
  },
  "attribution": { "utm_source": "instagram", "utm_campaign": "ncr_launch" },
  "submittedAt": "2026-12-20T10:15:00.000Z"
}
```

- `lookingFor`: `dating` | `serious_relationship` | `friendship` | `open_to_exploring`
- `interestLevel`: `definitely` | `maybe` | `not_sure` | `null` (the question is optional)
- `attribution` only contains UTM parameters present in the URL the visitor arrived on. It's empty otherwise. No cookies or tracking are used.
- `consent.text` and `consent.version` let you prove what the person agreed to. Bump `CONSENT_VERSION` in `form.js` whenever you change the wording.

### Your backend must still do these

Client-side validation is a convenience only, so your backend should:

- **Re-validate every field server-side** (required fields, email format, allowed `city`/`lookingFor` values, `ageConfirmed21Plus === true`, `consent.given === true`).
- **De-duplicate by email** (case-insensitive).
- **Rate-limit** by IP and email. The form includes a hidden honeypot field (`website`). Bots that fill it get a fake success and nothing is sent. Consider adding server-side bot protection too.
- Store the consent record, timestamp and version.
- Set CORS to allow only your landing page's domain.
- Follow India's Digital Personal Data Protection Act, 2023 (DPDP) and your own Privacy Notice for storage, retention, deletion requests and withdrawal of consent, including an unsubscribe link in update emails. Get legal advice on this, as this README is not legal guidance.

---

## Before you launch the ad campaign

- [ ] Replace `https://www.example.com/` in `index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`) with your **absolute** production URLs. Social previews won't show the image otherwise.
- [ ] Replace `privacy.html` and `terms.html` with final, legally reviewed content. The consent checkbox links to `privacy.html`.
- [ ] Replace `mailto:hello@example.com` in the footer with your real contact address.
- [ ] Connect the backend (above) and confirm the "Prototype mode" notice is gone.
- [ ] Test on a real Android phone inside the Instagram in-app browser.
- [ ] Add UTM parameters to your ad links, e.g. `?utm_source=instagram&utm_medium=paid_social&utm_campaign=ncr_launch`.
- [ ] Serve with HTTPS and gzip/brotli compression, and give `assets/` long cache headers.

---

## Customising

- **Colours, radii, shadows:** CSS variables at the top of `assets/css/styles.css`.
- **Copy:** all text is in `index.html`.
- **Hero visual:** an inline-SVG illustration in `.hero-visual`, labelled "Illustrative preview". The names on the cards are fictional examples, not real users. You can replace it with real product screenshots or consented photography.
- **Sticky CTA:** mobile only (under 900 px). It shows once the hero button scrolls out of view and hides when the form is on screen or after a successful submission.

## Accessibility notes

- Semantic landmarks, a skip link and a single `h1` with an ordered heading hierarchy.
- Every input has a visible `<label>`. Radio groups use `<fieldset>`/`<legend>`. Errors are connected with `aria-describedby` and `aria-invalid`.
- On a failed submit, focus moves to an error summary whose links jump to each field. Loading and success are announced through live regions and focus management.
- Inputs use 16 px text (no iOS zoom on focus), tap targets are at least 48 px, colour contrast is WCAG AA, and `prefers-reduced-motion` turns off all animation.
