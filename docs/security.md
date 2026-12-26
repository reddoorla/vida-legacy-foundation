# Security

This starter maps to **OWASP ASVS Level 2** as a baseline and treats the OWASP Top 10 as a checklist gated in CI.

## Defaults shipped

### Headers

- **Content-Security-Policy** — strict allowlist per directive ([sveltekit.config.js](../sveltekit.config.js)). `default-src 'self'`, `script-src` whitelisted to Prismic + Vimeo, `frame-ancestors 'self'` (clickjacking), `form-action 'self'`, `base-uri 'self'`. Violations POST to `/api/csp-report`.
- **HSTS** — `max-age=63072000; includeSubDomains; preload` ([netlify.toml](../netlify.toml)).
- **X-Frame-Options** `SAMEORIGIN`, **X-Content-Type-Options** `nosniff`, **Referrer-Policy** `strict-origin-when-cross-origin`, **Permissions-Policy** disabling camera/microphone/geolocation/FLoC, **Cross-Origin-Opener-Policy** `same-origin`.
- Headers are set both at the edge ([netlify.toml](../netlify.toml)) and in [hooks.server.ts](../src/hooks.server.ts) so they travel with the app, not the host.
- **One exception to the framing rules: `/slice-simulator`.** The Prismic Type Builder renders slice previews by framing it from `*.prismic.io`, and X-Frame-Options has no multi-origin form, so that route sends no X-Frame-Options and `frame-ancestors 'self' http://localhost:* https://*.prismic.io https://prismic.io` instead ([cms-framing.ts](../src/lib/security/cms-framing.ts)). It is `prerender = false` on purpose: as a static file it would get netlify.toml's `/*` `X-Frame-Options: SAMEORIGIN`, which the hook cannot remove. The page renders only the slices it is handed.

### Output handling

- SvelteKit auto-escapes all template interpolation. `{@html}` is reserved for Prismic-typed serializers; never used with user input.
- No `dangerouslySetInnerHTML`-style escape hatches in the starter.

### Dependency hygiene

- **Renovate** opens dependency and GitHub Actions PRs on a twice-daily cron ([.github/workflows/renovate.yml](../.github/workflows/renovate.yml), shared config in [renovate.json](../renovate.json)). It authenticates as the org-wide `reddoor-renovate` GitHub App, so a new repo is covered with no per-repo setup.
- **CVE scanning is nightly, not per-PR.** The fleet audit's `security` check (`reddoor-maint audit --only security`) reads GitHub's dependency alerts for the repo and falls back to `pnpm audit` without a token. Per-PR CI runs lint, types, build, the axe a11y gate and the test suites — it does **not** run `pnpm audit`, so do not treat a green PR as a vulnerability all-clear.
- Lockfile (`pnpm-lock.yaml`) committed and CI uses `--frozen-lockfile`.

## OWASP Top 10 mapping

| Risk                                             | Coverage                                                                                              |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| **A01 Broken Access Control**                    | Server-only secrets via env vars; no client-side auth in the starter                                  |
| **A02 Cryptographic Failures**                   | TLS-only via HSTS preload                                                                             |
| **A03 Injection**                                | Auto-escaped templates; parameterize when adding a DB                                                 |
| **A04 Insecure Design**                          | Threat model produced during discovery                                                                |
| **A05 Security Misconfiguration**                | Locked CSP + headers ([sveltekit.config.js](../sveltekit.config.js), [netlify.toml](../netlify.toml)) |
| **A06 Vulnerable & Outdated Components**         | `pnpm audit` on every PR + Dependabot monthly grouped updates                                         |
| **A07 Identification & Authentication Failures** | Use vetted providers (Auth.js, Clerk, Supabase Auth) when adding auth — never roll your own           |
| **A08 Software & Data Integrity Failures**       | Lockfile pinned; SRI when third-party scripts are added                                               |
| **A09 Logging & Monitoring**                     | CSP violations land at `/api/csp-report`; forward to a real sink in production                        |
| **A10 SSRF**                                     | Outbound calls go through an allowlist; no user-controlled URLs are dereferenced                      |

## CSP violation reports

The endpoint is at [`/api/csp-report`](../src/routes/api/csp-report/+server.ts). It accepts both legacy `application/csp-report` bodies and the modern `application/reports+json` batched format, and currently `console.warn`s the payload.

**Before launch**, replace the `console.warn` with a forwarder to your monitoring system (Sentry, Datadog, Logflare). Treat repeated violations from the same `blocked-uri` as a real signal — either a misconfigured CDN or an exploit attempt.

## Adding a new origin to CSP

Whenever you add a third-party CDN, analytics tag, or embed:

1. Identify the directive that controls it (`script-src`, `img-src`, `frame-src`, `connect-src`).
2. Add the host to that directive in [sveltekit.config.js](../sveltekit.config.js). Prefer specific subdomains over `*.example.com`.
3. Verify locally — open DevTools console, look for CSP violation messages.
4. After deploy, watch `/api/csp-report` logs for missed cases.

## Pre-launch security review

Run through [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) chapters V1–V14 and produce a remediation report. Pay particular attention to:

- V2 Authentication, V3 Session Management — if auth is added
- V5 Validation, Sanitization, Encoding — for any user input
- V8 Data Protection — for any PII
- V13 API & Web Service — for backend endpoints

## Reporting vulnerabilities

If you find a vulnerability in this starter, please email contact@tuckerlemos.com rather than opening a public issue.

---

# Vida Legacy Foundation — site-specific

## Turnstile is on, and the sitekey is not interchangeable

`PUBLIC_TURNSTILE_SITE_KEY` is set on Netlify to Cloudflare widget **"Site
Forms 3"** (`0x4AAAAAAEnswC9BSsKnj_T7` — a sitekey is public, it ships in the
page). `TurnstileWidget` therefore renders on the contact form and the modal,
and central verifies the token with that widget's secret
(`TURNSTILE_SECRET_KEY_3` on the reddoor-maintenance deploy). Verified
end to end on 2026-09-04: the page mints a 773-char token, `siteverify`
returns `success: true` for `vida-legacy-foundation-rd.netlify.app`, and a
real submission landed centrally as `status: new`, `spam_score: 0`,
`notify_status: sent`.

**A widget is bound to a hostname list, and getting that wrong fails silently
in the worst direction.** A sitekey served from a host its widget does not
list throws an uncaught `TurnstileError … 110200`, renders no iframe and mints
**no token at all** — and `/health` still reports `forms.turnstile: true`,
because that is a truthiness check on the env var and nothing more. It
happened here first: the obvious move is to copy `TURNSTILE_SITE_KEY_1` out of
reddoor-maintenance's `.env`, and that widget ("Forms 1") has been **full at
Cloudflare's 10-hostname cap** for weeks. Hence a third widget rather than the
fleet's last free slot. The fleet-side half of this is
[#689](https://github.com/reddoorla/reddoor-maintenance/issues/689) /
[#691](https://github.com/reddoorla/reddoor-maintenance/pull/691): the
`Turnstile widget` column no longer writes `pass` from an env var, and the
runbook is `docs/runbooks/turnstile-widgets.md` in that repo.

**Adding a custom domain breaks Turnstile until the widget knows it.**
`vidalegacy.org` and `www.vidalegacy.org` went onto "Site Forms 3" through the
Cloudflare API ahead of the 2026-09-29 DNS cutover, and a token was confirmed
on the real domain in an ordinary browser afterwards. The widget now holds
those two plus the netlify.app staging host. The same rule applies to any
future hostname.

Two things about testing it, both of which cost an afternoon:

- **An automated browser cannot solve the real widget.** Cloudflare answers a
  CDP-driven Chromium with error **600010** even when the configuration is
  perfect — the known-good `reddoorla.com` canary reports exactly the same
  thing under the same harness, and Playwright's own Chromium does too, headed
  or not. That is why `form-e2e` swaps in Cloudflare's always-pass test
  sitekey. What automation _can_ check is that the error is **not 110200**,
  which is the one that means the hostname is wrong.
- **The smoke suite used to discard this by name.** `ALLOWED_CONSOLE_PATTERNS`
  was applied to `pageerror` as well as console output, so the uncaught
  `TurnstileError` never failed a run. `tests/smoke/pages.spec.ts` now keeps a
  separate `ALLOWED_PAGEERROR_PATTERNS` that does not list Turnstile: console
  telemetry stays allowed, a throw does not.

CSP needs nothing further — `challenges.cloudflare.com` is already in
`script-src` and `frame-src` in `sveltekit.config.js`, and `connect-src` does not
need it (the challenge runs in Cloudflare's own iframe, under its own origin).

## Two CSP traps, both silent

1. **`p.typekit.net` belongs in `style-src`, not just `font-src`.** It serves a
   second stylesheet (`p.css`) as well as the woff2 files. With only `font-src`
   the browser blocks `p.css` and no face ever registers. The smoke suite's
   "the CSP lets the web fonts in" test holds all four pairs of host and
   directive on a production build; under `vite dev` the kit is fetched by
   Vite's own preload code, under `connect-src`, and proves nothing (#6).
2. **No inline event handlers.** The fleet's usual font trick —
   `media="print"` plus `onload="this.media='all'"` — is an inline handler, and
   this site's CSP grants `script-src` nonces _without_ `'unsafe-inline'`. A
   nonce never authorises an inline handler, so the swap is blocked, `media`
   stays `"print"`, and fonts are fetched but never applied with no error on the
   happy path. The plain `<link rel="stylesheet">` here is deliberate.

## Google Analytics, and why it is not the pasted snippet

GA4 (`G-34GXWCZ315`) loads through `$lib/analytics`, called from the root
layout. Google's standard snippet would half-work here: its inline
`gtag('config', …)` block has no nonce, so the CSP blocks it on server-rendered
routes. On prerendered ones it survives only while it sits above the head
placeholder in `app.html`. `initAnalytics` instead injects the external loader,
which needs only a host in `script-src`, and queues `js` and `config` itself.

The CSP carries Google's documented GA4 set: `www.googletagmanager.com` in
`script-src`; `*.google-analytics.com` and `*.googletagmanager.com` in
`img-src` and `connect-src`; `*.analytics.google.com` in `connect-src`.

It runs only when `location.hostname` is exactly `analytics.productionHost` in
`site-config.json`, so deploy previews, the netlify.app host, localhost and CI
never send hits. The loader is appended after the `load` event, when the
browser is idle. The measured cost of loading it eagerly is in the
2026-09-29 journal entries.
