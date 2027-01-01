# Vida Legacy Foundation — Work Journal

Running log of build work: what was done, why, and where it landed.
Chronological — newest entry at the bottom. [CLAUDE.md](../CLAUDE.md) is the
distilled technical record — the facts, stated as rules; this is the history of
arriving at them, including what was believed on the way and turned out wrong.

The convention is in [CLAUDE.md](../CLAUDE.md) under "The work journal": every
working session appends a dated entry, prose over bullets, why over what. **History
is never edited to be right** — an entry that stops being true is corrected by a
later entry that says which one it corrects.

---

## 2026-09-05 — Backfill: the four-day build, reconstructed

Written on day five from the commit log, 49 PR bodies, the GitHub issues, and 74
of Tucker's own messages recovered from 22 session transcripts. **It is a
reconstruction, not a contemporaneous record**, and everything below this line
should be read that way — the journal did not exist while the build happened,
which is itself the finding that produced it.

Seven researchers each took a slice of the history; a second agent fact-checked
each slice against the repo and returned 48 corrections, which are applied here.
That check was not ceremony: the first draft of the bootstrap section stated that
connecting Netlify to the repo "needs a human," which was the belief when issue #7
was filed at 00:08:35Z and was false by 00:14:51Z, when the same session did it
over the Netlify API using the fleet's GitHub App installation. A journal that
enshrines the superseded half of a belief is worse than no journal.

### The shape of it

Vida Legacy Foundation is a San Antonio organ-donation and transplant-support
nonprofit. The site is SvelteKit 2 / Svelte 5 / Tailwind v4 / Prismic on Netlify,
forked from `reddoor-starter`, translated from a Figma comp, shipping in English
and Spanish. **51 commits, 49 PRs, four days**, 2026-09-01 to 2026-09-04, across
22 agent sessions and three models — Opus 5, Fable 5.1 and Fable 5, which appear
65 times across 51 commits' `Co-Authored-By` trailers, because a squashed PR carries
one per commit it collapsed.

---

### Day 1 — 2026-09-01: bootstrap, brand, and the design's own numbers

The repo came off `reddoor-starter` through `/new-site`. `9970776` applied the
file edits — `package.json#name`, `ci.yml`'s `netlify-site`, `SITE_NAME`, a
de-branded README; branch protection and the fleet row were separate steps run
from the maintenance checkout.

**The brand palette was guessed before it was read, and it cost regenerated
assets.** `app.css` took its tokens from `VLF_Brand-Cheat-Sheet.pdf`, the client's
own handout. Stage A of `/figma-slices` then pulled the Figma variables and found
the PDF wrong by one value per channel — background `#fef5e9` → `#fdf5e8`, night
`#00263f` → `#01263f`, sand `#f1e9dd` → `#f2eadd`. Not academic: the logo SVG
exported from Figma bakes the Figma value, so the shipped lockup showed a **visible
seam** against the page ground, and `favicon.png` and `og-default.png` both had to
be regenerated on the corrected cream (`1fa3dc6`, #4). The variables were one
`get_variable_defs` call away the whole time.

**A fabricated design fact shipped into CLAUDE.md and lived there a day.** `62b366e`
asserted that white-on-green at 2.10:1 was the design's primary "register to become
an organ donor" button, and therefore a WCAG problem to design around. #4 measured
all three buttons in the comps: the design contains **no white-on-green anywhere**.
Every button is the `#263b02` + `#9cbf5b` couple, 5.86:1 in both directions. The
retraction is still in CLAUDE.md as an explicit note, which is the right way to
handle it.

The logo came out of Figma via `download_assets`, not from the Dropbox share link —
that link renders its file listing client-side, so there is nothing to fetch
server-side. The favicon's ceiling was settled the same day and has not been
re-litigated since: the mark is 2:1, so it can never fill more than half a square
tile's height; 94% inset over 84%, cream tile over transparent.

**Fonts.** The site started on kit `alh8out` because the fleet's shared kit had
`pragmatica` but not `pragmatica-extended`. The kit CSS was enumerated rather than
trusted — `document.fonts.check('300 16px "pragmatica-extended"')` returns `true`
even for a weight that does not exist, because it matches at family level after
fallback. Iterating `[...document.fonts]` and reading each face's `.weight` is the
only honest check.

**Two CSP traps, both silent, both found here.** `p.typekit.net` serves a second
stylesheet as well as the woff2 files, so it belongs in `style-src`, not only
`font-src` — with only `font-src`, no face ever registers. And the fleet's usual
`media="print"` + `onload="this.media='all'"` font trick is an inline handler, which
a `script-src` nonce never authorises; the swap is blocked, `media` stays `"print"`,
and fonts are fetched but never applied, with no error on the happy path.

**Stage A of `/figma-slices`** inventoried 17 slices, seven of them reuse of starter
slices with variations. Worth recording honestly: the repo's 17 slice directories
today are **not** that 17. The inventory counted a `BioModal` that never became a
slice and treated the full-bleed photo band as a MediaText variant; it became its
own `ImageBand` (#18). Thirteen VLF slices plus four inherited starter slices
happens to also equal seventeen.

**`PR #10` was squash-merged while only its first commit existed.** Commits kept
landing on the branch after the merge; they were orphaned — no CI, nothing on main —
and only recovered when #11 cherry-picked them. The same failure mode had already
appeared three hours earlier with an orphaned docs commit.

**The fixtures page was unusable for review on its first outing.** Tucker opened it
and got another project's site — a dev server from an unrelated repo held the
shared Vite port. Then: _"there are two mains, one of which is at a capped width so
nothing is displayign right, we also need actual placeholder images to assess."_
Both real. The layout already renders `<main id="main-content">` and the fixtures
page opened a second at `max-w-3xl`, squeezing every full-bleed slice to 768px. The
axe gate did not catch the duplicate landmark, because `landmark-no-duplicate-main`
is best-practice, not WCAG A/AA, and the gate runs `--fail-on-violations` on WCAG
rules only. The media fixtures were a 1×1 transparent GIF and the mocks pointed at
`unsplash.com`, which this site's CSP blocks outright.

The replacement placeholders were **the comps' own iStock images, watermark
included**, with a code comment calling the watermark "a standing reminder that
licensed imagery is still outstanding." That comment is the only place in the repo
the watermark was ever recorded. It becomes issue #56 four days later.

**The animation was in Figma all along.** `get_motion_context` returned empty and
that was read as "the design has no animation spec." It was a component **set** with
variants. The guess made in its absence was 3× wrong.

---

### Day 2 — 2026-09-02: the slices, the chrome, two locales

All 17 slices landed across batched PRs (#14, #16, #18, #20, #22, #24–#27), each
closing with `pnpm verify` green and an axe violation count. That count meant less
than it read: **the axe gate audits the fixtures page, not the site** — a fact not
established until day three.

Models and the custom type were pushed to Prismic **without the Slice Machine CLI**,
using the Custom Types API with the site's own `.env` token. `@slicemachine/manager`
works too but needs a `~/.prismic` login that had lapsed. Documents were authored
from the curated `mocks.json` payloads; **publishing stayed a human step in the
dashboard** and still is.

**The chrome is not a slice.** The footer renders from `site-config.json` through
the layout, so an author cannot reorder or remove it. The nav has no ground of its
own — it is transparent and fixed, and `$lib/nav-tone` maps the page's first slice
to the comp's variant.

**Two locales, one route tree.** English is master at bare paths; Spanish is `/es`,
through the optional route param `[[lang=lang]]`. `/en` is deliberately not a URL.
Prismic's ids (`en-us`, `es-mx`) never reach a URL.

**The chrome names a page, not a path — and a build failure forced it.** Removing
the `your-prismic-repo-name` sentinel re-armed loud-fail prerendering, and the
crawler follows every internal link it renders. A hard-coded `/about` in the nav
**fails the build** the moment that page is not published in the request's locale.
So chrome items carry a page reference and `loadSiteConfig(lang, publishedUids)`
links one only when its page is live. Add a chrome item for an unpublished page and
it costs nothing; hard-code its path and the next build fails.

**A stacked PR was lost to a deterministic GitHub behaviour.** #15 was stacked on
#14's branch because both touched the same generated files. Merging #14 deleted its
branch, GitHub auto-closed #15, and a closed PR whose base is gone **cannot be
reopened**. Re-pushed as #20.

**`DonationForm` was built to the comp and hidden the same evening**, behind a
`show_form` Boolean defaulting off. LGL's engine was measured for whoever wires it:
a multipart POST to `/form_engine/<id>`, but carrying a reCAPTCHA on LGL's own
domain-bound site key, a Rails authenticity token, and three required fields the
comp lacks.

Review rounds 2 and 3 landed here — the language switch that does not reload (a
view transition over a plain Kit link), the overlay recoloured to the menu's dark
green, and transitions required to earn themselves: _"only if we actually need it
for loading."_

---

### Day 3 — 2026-09-03: the measuring stick, built after the site

At 00:01 Tucker asked: _"is the site ready for my review against figma to your
mind?"_ Every one of the 17 slices had already been built, tested, axe-gated and
merged. The answer was `scripts/figma-compare` (#28) — comp geometry from Figma's
REST API, the rendered site measured the same way with Playwright, matched by text
content — followed immediately by #29, #30 and #31, **one per page, re-doing layout
and type on pages already called done**.

The harness found two comp facts no screenshot can show, and they drove most of the
deltas:

- **Figma trims Pragmatica Extended text boxes to cap height and baseline.** A 12px
  label reports an 8px box, a 60px line a 42px one — so every gap the comp specifies
  is cap-to-baseline. That single fact is why the footer's rows sat 46px apart
  against the comp's 38. The `t-*` utilities in `app.css` exist to encode it.
- **The comp pins bands as prototype sticky scrolls** — the whole slide-over
  behaviour of the homepage and Who We Are, which nothing in the per-slice loop had
  looked for.

Once measured, the fixes were precise: #29 lands every band within a pixel or two
(lead paragraph 216 vs 217, columns 985/985, stats card 327/327, closing panel
472/472). Nothing was learned that a Stage-A harness could not have supplied on day
one.

**Then nine PRs on one mechanism, two of them reverting the one before.** #33 gave
the closing statement a `min-h-dvh` band; round 4 answered _"the bottom is just
where it anchors, it shouldn't grow that much"_ and #34 reverted it, moving the
resting edge instead. #35 superseded #34's own fix, which had been inflating the
stats band's measured height — the number the stack maths is built on. #36 answered
_"there's a little gap that lets us see through to the image behing"_: `offsetHeight`
rounds to whole pixels and the real bands are 327.61 and 301.81, so every joint was
off by a fraction; a two-colour probe caught **5,404 device pixels** of the
photograph at 1366×768. #40 gave the navy band a viewport minimum; #41 reverted it —
"the space was on the wrong section, and it cost a screenful of dead navy
mid-scroll" — and paid the shortfall as `--cover-slack` below the closing line
instead, matching Nicole's screenshot exactly (1151px of viewport, a 204px strip).
#47 then found every band had been holding at `top: 0` under a 70px fixed bar, after
Tucker said it in plain words.

**The Spanish site answered in English three separate times, on three different
mechanisms.** #34: everything the chrome supplies itself — skip link, "Open menu",
the dialog's name — fixed by `$lib/ui-copy`. #42: the 404 page rendered the string
`error(404, …)` was given, written for a log; the contact action froze its English
copy at construction, so one action could only answer in one language; the footer
said "Contacto" where the client's own copy says "Contáctenos". #45: native
constraint validation speaks the **browser's** language and puts it in a bubble that
is not in the accessibility tree at all. Three passes, because each was found by
looking at a different thing rather than by one rule applied once.

**`app.html`'s comment ate the whole head — twice.** #43 added a comment mentioning
`%sveltekit.head%` by name. SvelteKit substitutes the first occurrence and only the
first, so the comment took the entire head and the real placeholder rendered as
literal text; the injected markup then broke the comment open, because it carries a
hydration marker that is a comment that ends. On every page: leaked text at the top
of `<body>`, `#main-content` pushed down 24px, two canonicals, two descriptions. The
first attempt at the fix **reproduced the second half while explaining the first** —
the reworded comment contained a comment terminator and spilled 19 head tags into
the body. Same defect class, twice, an hour apart, the second time in the act of
documenting the first. `pnpm verify` was green through both: it is not a console
error, not an axe violation, not a type error.

That fix also uncovered a green test that was green for the wrong reason — the 404
smoke test had been passing _because_ the head was broken; with `<title>` correctly
back in `<head>`, an unscoped `getByText("404")` matched the hidden title instead of
the visible `<h1>`.

**Mobile is not the comp scaled down.** Four full-bleed measurements held only at 1440. `heartEndPct` replaced a hard-coded 187.2%: the comp's open mask is 2696×2352
on an 860px band, so what it really fixes is the heart at **2.735× the band's
height** — the comp's own band still computes 187.2%, and a 390×664 phone needs
~534%. Full-bleed photos were being center-cropped _and_ magnified 2.8×, turning the
about masthead's embrace into a forehead.

---

### Day 4 — 2026-09-04: no scripts, and Turnstile

**Three PRs in 69 minutes, each merged before the next defect was found.** #51 at
23:12, merged 23:16. #52 at 23:28, merged 23:44. #53 at 00:11, merged 00:21 — its
commit opens "Follow-up to #52, which merged before these landed." One defect class:
a value or element only JavaScript supplies, rendered as if static. Both 260vh
runway stages rendered frame 0 without a script. `CountUp` showed "0+", "0 people",
"0%", "0 lives" — the `sr-only` sibling carried the truth, which is exactly why
nothing could see it. `PersonGrid`'s bios existed only inside a pop-up a click
creates, so they were absent, not hidden. The bio was still clipped after #52, losing
166px below an `aspect-square` card's `overflow: hidden`.

Two structural blindnesses hid all of it: the shared Playwright config forces
`reducedMotion: "reduce"` on every test, which collapses both runways through the
components' own media query — so a no-JS test **passes on a page with no fix at
all**. And opacity does not inherit as a computed value, so the `<h1>`'s own is 1
while it is completely invisible.

The most instructive failure in the build is in #53. Three coupled class names have
to agree across the component, `app.css` and `app.html`. A review harness renamed
`.countup-nojs` as a mutation test and **nothing caught it** — the unit suite stayed
green, and so did the no-JS smoke tests, because with no script the noscript rule
hides the other layer and the renamed one is the only thing painted. The first guard
written for it named the class in its selector and passed the mutation happily: a
renamed class simply stopped matching, so the test measured one element and found
one.

**Turnstile produced the richest cluster of false confidence in the build.** The
obvious first move — copy `TURNSTILE_SITE_KEY_1` from the fleet's `.env` — was the
trap: that widget has been full at Cloudflare's 10-hostname cap for weeks. A sitekey
served from an unlisted host throws an uncaught `110200`, renders no iframe, and
mints **no token at all**.

Three independent guards reported healthy through that. `/health` said
`forms.turnstile: true`, because it is a truthiness check on the env var that never
contacts Cloudflare — and that boolean alone fed the `Turnstile widget` column,
satisfying both halves of the guardrail meant to catch it. And the smoke suite
applied `ALLOWED_CONSOLE_PATTERNS` — which lists Turnstile by name — to `pageerror`
as well as console output, discarding the uncaught throw. #54's commit puts it
plainly: _"This suite watched exactly that ship today and stayed green."_

Then three corrections in 24 hours, each to a claim written that morning. #691
asserted that `form-e2e` swaps in Cloudflare's test sitekey so the real widget never
renders under the probe. #693 corrected a runbook written hours earlier — its browser
check said a healthy widget has an `iframe` child, but the fleet's widgets are
invisible mode, and a healthy VLF widget was measured with **zero iframes and a valid
773-character token in the same instant**; following the old text, an operator
condemns a working widget. #694 then found #691's claim outright false:
`CF_TEST_SITEKEY` reaches exactly one expression — the fake token _value_ — and
nothing writes `data-sitekey`. The real widget renders with the real key on every
nightly run against six live contact forms. _"The probe is generating the evidence
and discarding it."_

---

### Day 5 — 2026-09-05: what a launch audit found

A six-lens audit with adversarial verification found the launch blocker nobody had
filed: **all six photographs on the live site are watermarked iStock comps**,
including the home hero. Verified by eye. Recorded in the repo since 09-02 in exactly
one place — a code comment on the fixtures page — and in no issue and not in
CLAUDE.md's numbered "what is NOT done" list, which are the two places a launch audit
reads. Now issue #56.

The same night, #55 closed three gaps that had all been measuring nothing for days:
the axe gate ran over two dev fixtures and no real page (`pkg.reddoor.a11yRoutes`
absent — all eight real routes measured **0 violations** on the first run); the smoke
manifest never grew past the starter's three routes; and `/contact` and `/es/contact`
were missing from `sitemap.xml`.

The a11y gap had been **found and documented two days earlier** — #44's commit says
"The axe gate never audited a real route… CLAUDE.md implied wider coverage.
Corrected" — and #44's changed files are CLAUDE.md, fixtures and components.
`package.json` is not among them. The finding was written up as a doc correction and
left. The real fix was eight strings.

One correction to a claim made in that audit: `forms-notify-target` printing
`OPERATOR ONLY` was read as a missing client contact. It is not. The record already
carries `brooke@vidalegacy.org`, and `resolveRecipients` short-circuits on
`status !== "maintained"` **before** it reads that field, so the output is
structurally incapable of naming the client pre-launch. Nothing was outstanding
there.

---

## What to change for the next site

Forward-looking recommendations, not history — kept here because the evidence is
above. Ordered by what they would actually have saved.

### 1. Build the comp-measuring harness at Stage A, before the first slice

> Superseded in part by 2026-09-05 — the retrospective checked against the
> field. Building it early still holds; building it OURSELVES is the part that
> did not survive contact — three off-the-shelf tools do this, one of them
> free. See [process-review.md](./process-review.md).

`scripts/figma-compare` was built on day three, after all 17 slices were merged, and
immediately cost #29, #30 and #31 — re-doing pages already called done — plus nine
PRs on the sticky-band mechanism it should have specified once.

The two facts that drove nearly all of it are invisible in `get_screenshot` and
absent from `get_design_context`'s output shape: **Extended text boxes trimmed to
cap height**, and **prototype sticky scrolls**. Both are extractable from the
design's own data on day one.

`/figma-slices` Stage B step 5 currently reads "the operator reviews the Netlify
deploy preview" — a human-eye gate, for a client whose standard is "match the comp
within a few pixels." **The skill's definition of done contains no measurement at
all.** Move the harness into Stage A and add a numeric parity gate to the definition
of done, or this recurs verbatim on the next comp.

### 2. Point the gates at real routes at bootstrap

For four days the axe gate audited `/dev/a11y-fixtures` and `/dev/animate-in` and
nothing else, and the smoke suite covered three of eight routes. Every slice PR said
"axe 0 violations"; all of them meant the fixture passed.

The fleet's own comment on `a11yRoutes` records that the key exists "because scanning
only fixtures let a critical `image-alt` violation ship to five production pages with
CI green" — a lesson already paid for on a prior site, repeated here because the key
is opt-in and **nothing in `/new-site` sets it**. Set both lists at bootstrap and
grow them as routes land.

### 3. A pass must require positive evidence, never the absence of an error

> Superseded in part by 2026-09-05 — the retrospective checked against the
> field. This rule has a name — mutation testing — and as of #61 the repo
> measures it rather than aspiring to it. See
> [mutation-audit.md](./mutation-audit.md).

The single most expensive pattern in the build. `/health`'s `forms.turnstile` is a
truthiness check on an env var, and it was allowed to mean "the widget works."
`rendered` meant "the mount point is in the DOM," which the starter emits whenever
the env var is set. Each time, the fix reintroduced the same shape one step along —
the last one survived by exactly one error code.

State it as a rule: **an error matcher may only ever deny a green.** A pass requires
an artifact only a working system produces — a 2xx for the script, a minted token, a
real submission traced end to end. And a field that can only observe configuration
must never be named after the thing it cannot observe.

### 4. Enumerate the defect class before fixing an instance

Four PRs on no-JS, three of them in 69 minutes, each merged believing it had closed
the class. Four PRs on Spanish, each found by looking at a different thing. Two
shipments of the placeholder bug, an hour apart. Nine PRs on sticky bands.

When a defect is found, the next question is _what else is in this class_ — every
value a script supplies, every string the CMS does not write, every
`%sveltekit.*%` placeholder. Enumerate, then fix once.

### 5. Anything found and not fixed in the same PR gets an issue

The `a11yRoutes` gap was correctly diagnosed on day three and written up as a
documentation correction; the eight-string fix waited two more days. The watermarked
photography lived in a code comment for four days and became the largest launch
blocker. Neither was in a tracked list.

A doc correction is not a fix, and a code comment is not a tracker. If it is real and
not fixed now, it is an issue with a described fix — otherwise a launch sweep will
miss it, and one did.

### 6. Treat a coverage claim as a claim about code

> Superseded in part by 2026-09-05 — the retrospective checked against the
> field. The corollary — break the thing on purpose — is mechanised in #61,
> and it caught this session shipping a vacuous test within the hour of
> restating it.

"The suite covers this" is a statement about a file and must be made by reading that
file. Three claims in the Turnstile work were written and found false within 24
hours, including one that a probe swapped the sitekey when it demonstrably did not.
Documentation written in the same session as the fix is a hypothesis, not a record.

Corollary, learned the hard way: **write the test that fails for the reason you think
it fails, by breaking the thing on purpose.** A guard naming a class in its selector
passed a rename happily. And check what the shared harness forces — `reducedMotion:
"reduce"` made a whole class of new tests vacuous while they passed.

### 7. Do the locale inventory the day the second locale is decided

Spanish was decided on day two and the route tree landed the same day; English then
shipped to Spanish readers three more times, in three different layers. The rule now
in CLAUDE.md — anything a visitor can read that Prismic does not write is code —
was written afterwards, and nothing enforces it.

Also: author the second language by **mirroring comparable sites in that language**,
not by translating. Tucker had to say so: _"en linea sounds very literal to me, find
a similar site and mirror their spanish for things like this."_

### 8. Record what a review note was _not_ about

The note _"still the wrong stock photo"_ was actioned correctly — the image the
client wanted replaced the one they didn't. The replacement was itself a watermarked
comp, and the round closed cleanly on its own axis while leaving the larger problem
in the same asset untracked for three more days.

Relatedly: a client note names **where they saw it**, not what causes it. Fixing at
the reported location produced two full reversals in two days.

### 9. Branch per batch, and keep in-flight state outside the transcript

`PR #10` was squash-merged while commits were still landing on its branch, orphaning
them with no CI. `PR #15` was stacked, auto-closed when its base was deleted, and
could not be reopened. Both are deterministic, not judgment calls.

Across the build there were five interruptions — two session limits, a model
handover, a context exhaustion, and a crash — and Tucker asked what was running
three separate times. That is the signal that in-flight work had no durable readable
home. This journal is part of the answer; a short "in flight" section in the session's
own notes is the rest.

### 10. Verify on a production build

> Superseded in part by 2026-09-05 — the retrospective checked against the
> field. Not merely unimplemented: BOTH browser gates run `npm run vite:dev`,
> so the harness that enforces the other nine contradicts this one. Filed as
> reddoor-maintenance#700.

Some defects are not merely invisible on the dev server — it **actively hides**
them. The no-JS runway bug needs a real build; the font path loads by a different CSP
directive in dev than in prod, which is why issue #6 is still open. It is the last
of the four issues filed on day one that has not been closed.

---

## 2026-09-05 — the retrospective checked against the field, and three of its rules made mechanical (#61, #62, starter#116)

The entry above is the inside view: ten recommendations drawn from our own
defects, written with no reference to how anyone else solves the same problems.
This is the outside check — eight research agents across four angles, every
claim verified against this repo rather than taken on report — and then the
three highest-value recommendations actually implemented, so the review rests on
evidence rather than intent. [process-review.md](./process-review.md) is the
full document; this records what it cost and what it corrected.

**The most useful finding came from the checker.** An agent asked how the field
stops coding agents making confident false claims reported that this repo's
`CLAUDE.md` still carried the stale paragraph about the axe gate scanning only
`/dev/a11y-fixtures`. It does not — `a11yRoutes` landed in #55 and the paragraph
is gone. The agent had reasoned from the retrospective text in its own prompt,
which describes the pre-fix state as history, and never opened the file. A
report about hallucinated completion claims, containing one, from an agent told
in its own brief that this was our number-one failure mode. The check costs one
grep.

**Recommendations 3 and 6 have a name, and it is fifteen years old.** _A pass
must require positive evidence_ and _break the thing on purpose_ together
describe mutation testing. Four days of hand-derivation, one defect at a time,
for a technique with mature JS tooling since 2010. `pnpm test:mutate` (#61) now
runs it, deliberately outside `verify` and CI: nine minutes, and the output is a
reading list rather than a pass.

The first run scored **81.21%** — 1,219 mutants, 989 killed, 191 survived, 38
never reached. The headline is fine and beside the point. `src/lib/turnstile.ts`
scored **40 with no unit test at all**: the module at the centre of the whole
positive-evidence lesson, whose misconfiguration buckets every real lead as
spam, was the lowest-scoring file in the repo. Its entire `onerror` handler
could be emptied — which leaks a dead `<script>` into `<head>` AND never clears
the cached promise, so one network blip disables the widget for the life of the
page — with nothing red. `/health`'s `prerender = false` could be flipped to
`true`, freezing the endpoint the fleet polls into a build-time snapshot
reporting `ok: true` forever. And `/health`'s `.trim()` on the sitekey is
documented in a comment as making a whitespace value "report dark here too";
dropping it survived, because every fixture used a well-formed key — which is
recommendation #6 catching itself. Six files went from ~50% combined to 94.44%;
#58–#60 hold the rest.

**The strongest datum of the day is a test that passed when it should not
have.** Building the rendering matrix (#62), the no-JS heart assertion was
break-tested by deleting `mask-size: auto 273.4919%` from `app.html`. It stayed
green: the `-webkit-mask-size` line directly above still supplied the value. The
assertion was vacuous, written and about to be committed by the same session
that had spent the morning putting "break the thing on purpose" into three
repositories. The rule is not aspiration and it is not automatic — it caught its
own author within the hour. Removing both declarations reds `no-js` and
`phone-no-js` and leaves the scripts-on cell green, which is correct.

**Eleven invariants now run in four cells instead of one.** Every no-JS and
reduced-motion-phone defect this site shipped was found by hand, and its test
then lived in the single cell where it was discovered. "The heart covers the
band" ran only at 390×664; "the stats are not zeros" only without scripts; "the
heading is painted" only on the desktop no-JS page. All three are true of every
rendering state. `tests/smoke/rendering.spec.ts` holds them with no `test.use`
of its own and `playwright.config.ts` runs it across {desktop, phone} ×
{scripts + reduced motion, no scripts + full motion}. 22 tests became 67.

Not all four combinations of those axes, deliberately: a visitor with scripts
and full motion sees frame 0 for two seconds by design, so "the heading is
painted" is false of that state on arrival and asserting it would be wrong
rather than strict.

The heart check had to be rewritten to get there, and it is now the only thing
that measures the no-JS claim in a browser. The two halves express the mask
differently on purpose — `<pct>% auto` with scripts, `auto 273.4919%` without —
and CLAUDE.md argues they are algebraically identical at every aspect. Nothing
could check it, because parsing the first token as a width is a NaN on the
no-JS form.

**Aria snapshots, not pixels.** `tests/__aria__/` holds ten accessibility-tree
snapshots of the chrome: nav per route, footer per locale. The tree is identical
on macOS and CI's Linux, where font rasterisation differs enough that a
screenshot baseline needs a container or a tolerance; it is text, so it reviews
in a PR. Verified against the bug class that actually shipped here — swapping
`openMenu: "Abrir el menú"` for `"Open menu"` reds `/es` with a one-line diff,
and English reached Spanish readers three separate times on this build, each
round found by eye. It would **not** have caught the head-in-`<body>` bug:
`<meta>` and `<link>` are not in the accessibility tree. Worth saying, because
the temptation is to claim a new gate covers the last defect that hurt.

**Recommendation #10 is worse than unimplemented.** Both browser gates —
`configs/playwright-a11y` and the a11y audit's synthesized config — start the
system under test with `npm run vite:dev`. So the harness that enforces the
other nine contradicts this one, and all 67 assertions in the new matrix inherit
it. Observed live in a run today: the dev server fires a `connect-src` CSP
violation for the Typekit stylesheet that production does not, which is issue #6
— open since day one and uncloseable by a gate that runs in dev. Filed as
reddoor-maintenance#700, and it is now the ceiling on everything else here.

**Beliefs corrected on contact.** Two, both mine.

The parity harness is a **commodity**, and I briefed the research on it as our
most distinctive asset. uiMatch does the same job open-source with a fidelity
score, ΔE2000 colour and CI exit codes; Fidel sells the architecture as a $29
GitHub Action; Uiprobe went free in April; Figma has acquired the leading
open-source visual-diff team. Ours is 542 lines across six scripts, of which the
comparator is 121, with no score, no threshold and no exit code. Recommendation
#1 — build it at Stage A — stands on its own evidence. _Build it yourself_ does
not. The one genuinely novel piece is the cap-height trim, which no tool in the
field documents, and which is worth writing up publicly.

And the thing we are actually ahead on got one sentence in the research, filed
under "secondary": the corrected trap corpus plus this journal, read by an agent
before it acts. Cline's Memory Bank — the closest widely-used equivalent —
rewrites `activeContext.md` every session and would have compacted the
white-on-green correction away the first time it stopped being active context.

**Honest accounting, and it points at this file's sibling.** `CLAUDE.md` is 963
lines, ~13K tokens, loaded into every session whatever the task. The only
measured study of that artifact class (Gloaguen et al., ETH Zurich,
arXiv:2602.11988, Feb 2026 — 138 tasks, four agents) puts developer-written
context files at **+4% task success for +19% inference cost**, and concludes
that unnecessary requirements in them make tasks harder. The archive is worth
having; keeping all of it always-on is not. Which cuts directly against what
this session spent its morning doing — adding the journal convention to that
file across 39 repositories. The rollout was still right. The size of this
particular file is a separate problem and it is now the largest one on the list.

**One claim withdrawn before it shipped.** The starter PR said journal entries
are anchored to "a PR under branch protection and a green `pnpm verify`." This
retrospective established that a `pnpm verify` pass was granted on the absence
of an error string, and that the axe gate audited no real page for four days
while every PR reported 0 violations. An anchor to a gate that demonstrably lied
is the appearance of provenance, which is worse than none. It is not in the
merged text.

**The journal rule was half a mechanism.** It says a superseded entry is never
rewritten — a later entry corrects it and names which one — which puts the
correction at the bottom of the file and leaves nothing pointing to it from the
paragraph a reader lands on. Forward pointers close that, and four of the ten
recommendations above now carry one. A pointer is navigation, not content: the
prohibition is on editing the claim, and a pointer makes no claim. Rolled out to
33 fleet repositories today (starter#116). The evidence it was needed turned up
by accident — `a-budget`'s `CLAUDE.md` was already doing it by hand,
uncommitted, in a working tree nobody had committed from: `**SUPERSEDED WHILE IN
DEBT PAYOFF — see "Envelopes: pure retroactive" below.**` Somebody hit the
problem and invented the fix locally, which usually means a convention is
missing rather than a person is wrong.

**Not done, and why.** `a-budget` is the one repository of 34 that did not get
the forward-pointer paragraph: its `CLAUDE.md` had uncommitted changes modified
two hours earlier, and moving the remote branch under a possibly-live session is
exactly what the concurrent-sessions rule exists to prevent. It needs one small
follow-up once that work lands.

## 2026-09-05 (evening) — CLAUDE.md split, uiMatch tried for real, and the trim turns out to be per style (#64, #65)

Three of the review's own recommendations, done the same day, plus the fix for
a failure that had nothing to do with this site.

**CLAUDE.md is 297 lines, from 1,006 (#64).** Every moved section went verbatim
into `docs/` — brand, layout, rendering, locales, forms are new; security and
accessibility took appended sections — because the review's finding was that
the corpus is the asset and the always-on file is the cost. What stays is what
a session must not violate, plus twelve one-line site rules under Traps, each
linking to its evidence. The split ran as a script with line accounting and
failed once: the `## 2026-09-04` _example_ inside the journal section's code
fence parsed as a heading. Nothing had been written; the parser is fence-aware
now. One thing surfaced by doing it: the a11y-gate paragraphs had lived inside
"Brand colours" since the day they were written, because contrast is what axe
measures. They are in accessibility.md, where a session looking for the gate
would look.

**uiMatch, evaluated by running it, not by reading about it.** 0.4.0 from npm
(1,429 downloads last month; 15 stars; "Experimental / 0.x … not
production-ready" in its own README; last npm publish 22 July, repo pushed
today). Against this site's production build, three comparisons.

Every first run failed on `UIMATCH_IMAGE_SIZE_MISMATCH`, for two reasons that
are not in the quick start: the default is `size=strict`, and the viewport is
derived from the Figma render's _pixel_ width — 2880 for a 1440 frame at 2× —
so the implementation was captured at 5760. `viewport=1440x860 size=pad` is the
incantation. Twenty minutes to learn it.

With it: the nav scored 31/100 at 96.5% pixel diff, which is the ground — the
Figma node is exported on cream and ours is transparent over the green hero —
plus the EN | ES toggle the comp does not have. The tool cannot separate "wrong
ground" from "wrong layout". The donate page scored 69 with a **46.1% area gap**,
and that one is _correct_: the comp draws the on-page form, we ship it hidden
behind `show_form`, and the gate failed on exactly the deliberate difference it
should fail on. Then the part that decides it: the only typography finding on
the page's `<h1>` was `font-family: "pragmatica-extended…" vs "Pragmatica
Extended"` — Adobe Fonts' slug against Figma's display name, flagged
`autoFixable: true`. A false positive, and **no size, line-height, tracking or
position delta of any kind.** Its style layer is a computed-CSS string compare;
`styleFidelityScore: 0` on a page that is a few pixels off.

Two more, both about this site rather than the tool. `textMode=descendants`
collected "Español Español Who We Are Donate Contact Us Become a Donor" from the
nav — the no-JS menu list, in the DOM and hidden — while the Figma side was
empty, because the wordmark is vector. And a screenshot of `main` contains the
**footer**, because `main::after` grows by `--footer-h` and `main + footer` is
pulled up over that spacer for the sticky cover. Any element-screenshot tool
inherits that here.

Verdict: a pixel regression gate with exit codes, which works and which we do
not have; not a typographic diagnosis, which we do have and it does not. The
review's "commodity" line was half right — the score-and-gate half is
commoditised; the per-run cap-height-aware comparison is not in it. Not adopted:
for three pages the setup traps cost more than the gate returns, and it has no
component surface to point at. Revisit at 1.x, or if the slice simulator ever
serves stable URLs. A forward pointer sits on the review's harness section.

**The trim is per style, not per family — and the API says so.** Pulling the
donation and home frames from the REST API today and grouping single-line text
nodes by style: Pragmatica Extended 300 at 60px reports a **42px** box on an
81px line-height; 36px → 25; 18px → 13; 12px → 8. Ratio 0.667–0.722, which is
the face's cap height (≈0.70em) rounded to whole-pixel boxes. Each carries
`style.leadingTrim: "CAP_HEIGHT"`. And the 10px field labels are Pragmatica
Extended too, box = 15 = line-height, no `leadingTrim`. CLAUDE.md said "Figma
trims its Pragmatica Extended text boxes" from day three until this afternoon;
the belief was one level too coarse. **The harness did not record the field.**
`pull-figma.mjs` saw the 42px box and could not say why; it records `trim` now,
here and in the starter.

`text-box: trim-both cap alphabetic` — the CSS side, already in six `t-*`
utilities — reached Baseline newly-available in late August: Chrome/Edge 133,
Safari 18.2, Firefox 154 (18 August 2026). Two weeks ago. The write-up is
[figma-cap-height-trim.md](./figma-cap-height-trim.md), built entirely from
today's measurements so it can be published without a caveat.

**And the archived-repo failure, fixed where it recurs.** Three sessions have
run a fleet sweep to completion and found at push time that `reddoor-mailer`
and `the-pointe` reject writes — and this one reported the cause wrongly as
"dead remotes"; both remotes answer, both repos are archived, and from inside a
clone those look identical. `scripts/fleet-repos.sh` in reddoor-maintenance
(#701) answers it before the work: one `gh repo list` per owner, 3.9s for 39
checkouts, bash 3.2 because that is what macOS ships. A five-line
`~/.claude/CLAUDE.md` points at it, so a session in a site repo learns it too.
The script also found that the checkout `welcome-to-the-flower-court` is
`tucksravin/invitations` — directory and repository names are not the same
thing, and a sweep assuming they are addresses the wrong repo.

**Not done.** `a-budget` still lacks the forward-pointer paragraph, for the same
reason as this morning.

## 2026-09-08 — The hero's dark overlay stops at the heart, not the green (#66)

Nicole, on Discord yesterday: "could the dark overlay on the homepage masthead
only apply to the image, not the green cutout?" One note, and the whole session.

`HeartHero`'s legibility scrim was a **sibling** of `.heart-mask` — `absolute
inset-0` over the stage — so it covered everything the stage painted. At rest
the heart is 46.49% of the band, which means the other ~85% of the frame is
`--color-green`, and the scrim was laying a 0.52-alpha gradient across it. The
green went to a muddy olive toward the bottom. That is a flat brand fill the
comp never darkens, and it had been shipping since the slice was written.

The fix is one move: the scrim goes **inside** `.heart-mask`. A CSS mask applies
to everything an element paints, children included, so the scrim inherits the
heart's size and position for free — in every frame of the opening, and in the
scriptless one, where app.html's noscript block overrides `mask-size` and
`mask-position` on `.heart-mask` alone. The alternative was duplicating the mask
rules onto `.hero-scrim`, which would have meant moving `--heart-size` /
`--heart-y` up to the stage AND adding a second selector to the noscript block —
two more places to keep in step with a geometry that is already derived in three
(the component, `heart.ts`, and a hard-coded 273.4919% in app.html). Containment
needs none of them.

**The copy was never at risk, and it is worth writing down why**, because the
scrim exists for exactly one reason and it looked like this change removed it.
`COPY_AT` is 0.6; `HEART_OPEN_THROUGH` is 0.55. The copy is revealed _after_ the
heart is fully open, and `heartEndPct` guarantees an open heart covers the
stage at any aspect. So the scrim is under the copy in every frame the copy
exists in — it can only be clipped away where there is no copy.

Proved rather than argued. Before/after captures at three scroll positions on
1440×860 and 390×664, diffed per pixel:

| viewport | rest                 | mid-open (0.3) | open (0.8) |
| -------- | -------------------- | -------------- | ---------- |
| 1440×860 | 47.09%, rows 342–859 | 14.43%         | **0 px**   |
| 390×664  | 53.17%, rows 264–663 | 0.14%          | **0 px**   |

Every changed pixel is the green under the gradient; the open frame is
byte-identical on both. The ground at the bottom-left corner at rest goes
`#404e28` → `#87a353` (brand green under the grain layer); the photograph inside
the heart at the same moment is `#635b5c` in both, delta `0,0,0`. The phone's
mid-open number is 0.14% and not a bug: `heartEndPct` gives a 390×664 stage a
533.76% heart, so by 0.3 of the runway it has already covered nearly everything.

**Two harness lessons, both from getting it wrong first.** (1) Reconstructing
the "before" state by reparenting the scrim in the live DOM is not the same
experiment: `appendChild` puts it _after_ `.hero-copy`, so it painted over the
heading and the first probe read a cream glyph as if it were the ground. Even
`insertBefore` the copy still reported 2–3% of the frame differing, all of it at
glyph edges, because the two captures were separated by a scroll that had not
settled to the same integer y. A `git stash` A/B — two clean page loads of two
real code states — answered in one run what three rounds of DOM surgery had
muddied. (2) A screenshot pair is only evidence if the thing you are measuring
is the only thing that moved.

**What was NOT run, and why it does not matter here.** `pnpm test:mutate` is a
session gate, but Stryker's `mutate` globs in `stryker.config.json` are `.ts`
only (`src/lib/**/*.ts`, `src/params/*.ts`, `src/routes/**/+server.ts`). This
change is a `.svelte` file and its test; `heart.ts` is untouched, so the
mutation score is structurally incapable of having moved. The aria snapshots
did run — they are inside `pnpm test:smoke`, and `pnpm verify` is green
end to end.

The no-photo case keeps the full-bleed scrim in an `{:else}`. Without an image
there is no heart to clip to and the copy would sit on bare `--color-green`,
where cream is 1.94 — the one thing brand.md says this design never does. The
scrim carries the bottom of the band back to ~4.5, so losing it in the else
branch would have been a silent contrast regression axe cannot see, because the
a11y fixtures render the slice with its mock image.

## 2026-09-09 — Nicole's second review round: four notes, and one of them was a bug the comp had been blamed for

Four notes from Nicole in `#vida-legacy-foundation`, two with phone
screenshots. Taken together in one branch because they are one review round.

**The (+) that opened nothing.** She asked to "disable the (+) button if a bio
does not exist". The first read of this was that it _overrode_ the comp, because
`PersonGrid` said so in a comment: the comp draws a "+" on every leadership card,
and `opens()` was `!board || isFilled.richText(p.bio)` — deliberately true for
every leadership card, bio or no bio, with the reasoning that a bio not yet
written would open to "the name, role and address alone". Following that through
the component is what corrected the belief. The pop-up's bio block is guarded by
`isFilled.richText(current.bio)`, so a card with no bio opened a dialog
containing the name, the role and the email — the three things already printed
on the card face — and the trigger announced itself as "Read the bio for
&lt;name&gt;" on the way in. That is not a design decision being overridden; it
is a dead end, and a broken promise specifically to a screen reader. The comp
puts a "+" on every leadership card because in the comp every leadership person
_has_ a bio; the bio-less card is a content state it never drew. Nobody on
/about has a bio today, so this was all three leadership cards, live.

`opens()` is now `isFilled.richText(p.bio)` and the `board` distinction leaves it
entirely — both styles say the same thing, which is what the board rule already
said.

**What that broke, and why the breakage was the good news.**
`tests/smoke/pages.spec.ts` had `/about hides the controls that cannot open a
bio`, and it went red — not on the hiding, but on its own floor guard
(`[data-bio-toggle] matches nothing — has it been renamed?`). /about now renders
no bio controls at all, because nobody there has a bio. The guard exists because
"none are showing" is also true of a selector matching nothing, and it did
exactly the job it was written for. The test now loads `/dev/a11y-fixtures`,
which is the only rendered bio on the site, the same page its sibling test
already used.

**The square cards.** "Height of the box matches height of content instead of
being a perfect square. Too much real estate for the names." A photoless
leadership card was `aspect-square`, and with `headshots` off at launch that is
every leadership card — a name, a role and an address in the top third of a
full-bleed square. Measured at 390px before: 327×327 with 119px of content, so
64% of the card was empty. Now `sm:aspect-square`: 327×119 for Brooke and Vilma,
327×143 for Holly (two-line role), and the comp's square returns at `sm` where
the cards are two and three up. The board card is untouched at `min-h-[200px]`.

**The sticky that ate the paragraph.** The mission band is a `sticky-cover`: the
comp pins it and the columns band slides over it. That works while the band's
copy fits on the screen above the band covering it, and on a 390×664 phone it
does not — her screenshot has the paragraph cut mid-word at "and embraced while
connecting" with the columns band already over it. New modifier
`.sticky-cover--from-md`: in flow below `md`, pinned above it. It has to sit
after the base rule in app.css — same specificity, so source order is the only
thing deciding — and that is precisely the kind of fix that can be silently
undone by a later edit, so the invariant is asserted against a real cascade in
`rendering.spec.ts` rather than as a class name. Verified by neutering the
selector and watching the phone cell fail (`expected "relative", received
"sticky"`) while the desktop cell passed.

Deliberately narrow: `ImageBand` is the only other `sticky-cover` and it pins a
photograph, which has no text to clip; the closing statement is bottom-anchored
and rests on its last line by design. Neither was in the note and neither is
changed.

**The about page opening itself.** "could the about page open automatically as
well?" — the same request that gave the hero its opening on 2026-09-03, for the
band that opens /about and /donate. `PageMasthead` already had HeartHero's
runway mechanics; what it lacked was the opening. Rather than copy forty lines,
the auto-open moved to `$lib/utils/autoOpen`: the three decision helpers
(`shouldAutoOpen`, `playedThisSession`, `navigationType`) that were never
heart-specific in the first place, plus a new `runAutoOpen` holding the beat,
the gesture cancel and the easing. HeartHero's effect is now nine lines and
`heart.ts` is back to being about hearts.

One thing that is genuinely new rather than moved: **the mark is keyed by
path**. /about and /donate both draw a PageMasthead, and a single
`vlf:masthead-opened` would have let the first page visited spend the second
one's turn — /donate would sit shut for the rest of the session with no
indication why. `vlf:masthead-opened:${location.pathname}`, and there is a test
for exactly that ("keys the mark per band").

**Why the wiring is unit-tested and not smoked.** None of the four Playwright
cells can exercise an auto-open: `chromium` and `phone` inherit
`reducedMotion: "reduce"` from the shared config, which declines by design, and
both `no-js` cells have no script to run it. That is why the hero's opening
never had a smoke test either. `runAutoOpen` is therefore driven directly under
fake timers, and `PageMasthead.test.ts` asserts only that the slice is wired to
it and finishes past `COPY_AT`.

`pnpm verify` green end to end. Measured after, at 390px: the band computes
`position: relative`, and the mission paragraph's bottom is 489 of a 664
viewport — it fits with room to spare.

**One thing looked wrong and was not.** The phone screenshots show a 15px cream
strip down the right edge: `main` is 375 wide in a 390 viewport. That is
`scrollbar-gutter: stable` (app.css) reserving room for a classic scrollbar in
headless Chromium — `scrollWidth` is 375 against a 390 `clientWidth`, so nothing
overflows, and a real phone with overlay scrollbars shows none of it. Nicole's
own screenshots have the green going edge to edge, which is the proof.

---

## 2026-09-10 — Five of the six photographs are licensed now; the hero is not (#56, release `aqMzexEAAAxmnrN7`)

Nicole posted the purchased-stock folder in Discord at 21:54 — a 94MB Dropbox zip,
`iStock-2026-09-10/`, five files. #56 wanted six. **The hero is the one that
wasn't bought**, and that is the finding of this session, not the swap.

The five that arrived are the same pictures already on the site, unwatermarked.
That is provable rather than assumed: each purchased original has the aspect
ratio of the comp crop it replaces, to within a rounding error — 8640×5760
(1.50000) against the icon-columns crop's 1280×853 (1.50059); 7008×4672 against
the image band's 1024×682 (1.50147); 4873×3568 (1.36575) against
`comp-home-testimonial-2.jpg`'s 1024×750 (1.36533); 7368×4428 (1.66396) against
the about masthead's 1024×615 (1.66504). Same crops, more pixels. So every
`edit` stayed at `zoom: 1, crop: {0,0}` and nothing needed re-framing. Four of
the five were also confirmed by reading the iStock id burned into the bottom-left
of the comp still in Prismic — `2202106824`, `2172612894`, `1459779817`,
`1030913030` — and matching it to the purchased filename.

The hero fails all of that. `comp-home-hero.png` is 768×432, a waiting-room
photo of two women and a doctor, with "iStock by Getty Images" across the middle
and **no id band at all** — the comp was cropped out of the Figma frame, and the
strip carrying the number went with it. Enlarging the stored asset to 2400px
recovers the wordmark and nothing else. So there is no id to hand anyone: the
photo has to be found in iStock's library by eye, or the hero given a different
picture. #56 said the hero "needs a wide original"; the sharper problem is that
nobody can currently name which original.

**What shipped.** Five assets uploaded and four documents staged — `home` and
`about` in both `en-us` and `es-mx` — in release "Licensed stock photos
(replaces watermarked comps)". Not published; that stays a human step in the
dashboard.

Uploaded at 3200px on the long edge, JPEG quality 88, 1.1–1.8MB each, down from
9.4–29.2MB at up to 8640×5760. The site serves at most 2560px, so 3200 is
headroom rather than waste, and the licensed masters stay in Dropbox where they
belong. Filenames carry the id — `vlf-two-men-embrace-istock-1385054127.jpg` —
so the licence is answerable from the asset library alone, forever. That is the
cheap fix for how this went wrong the first time: the watermark was recorded in
one code comment and nowhere a launch audit reads.

Alt text was preserved verbatim in both locales, per #56 — including the English
image band's **"two woman hugging"**, and that one is deliberate. It reads like a
typo and it is not: it is Tucker's own wording, set by hand on production on
2026-09-03 after a session staged "A daughter embracing her mother at home" over
it. That release (`apjwExEAAI5CBJkp`) then had to be abandoned as stale, because
publishing it would have overwritten his words with mine. So the rule that came
out of it holds here too — **an agent does not improve the client-facing wording
a human has already chosen**, and the grammatical argument is not a licence to.
Flagged once in this session before the history was checked; that flag was wrong.

**Two mechanics worth not rediscovering.**

`PRISMIC_API_TOKEN` from the site's own `.env` authenticates directly against
`https://asset-api.prismic.io/assets` — `Authorization: Bearer …` plus a
`repository: vida-legacy` header, multipart `file=@…`, and it returns
`{id, url, width, height}` ready to paste into an `ImageContent`. This matters
because the Prismic MCP's `upload_asset` only accepts a **public HTTPS URL** it
fetches server-side, which for local files means putting a client's licensed
photographs on a temp file host first. It doesn't have to be done, and it
shouldn't be.

The Content API exposes the editor's slice keys as `slices[].id` —
`icon_columns$f4376253-a0e7-4336-a86c-70301dc52db5` — which is exactly the
prefix `update_document` paths need, so addressing one field does not require
pulling a whole document's `paths` list first (the home page's is ~100 entries).
**Group item keys are not exposed** (`__key` comes back null), so the two
testimonial images still cost one scoped `get_document`. And slice keys are
**per locale** — the ES home's `icon_columns$a5c996e7-…` is a different uuid
from the EN one, confirmed by trying the EN path against the ES document and
getting "not addressable". Assuming translated documents clone their keys would
have written the wrong fields quietly.

---

## 2026-09-11 — The hero was never a photograph (#56, release `aqQovhEAAMd6oDpA`)

The sixth photograph, the one yesterday's entry said had "no recoverable id",
was never a photograph. Erik posted the hero asset at 13:25 and it was an iStock
**clip** — `iStock-1831051144.mov`, 911MB of ProRes 422 10-bit, 3840×2160,
23.976fps, 10.47s. Nicole's comp had used a frame grab of it, which is exactly
why the still carried an "iStock by Getty Images" wordmark across the middle and
no id band: the band is burned into the bottom of a comp, and the crop out of
the Figma frame took it.

Confirmed rather than assumed. Frames were sampled at 4fps and each scored by
SSIM against the comp still: the best match is **frame 1, SSIM 0.79** — against
a watermarked 768×432 upscale, so the ceiling is well under 1. Everything after
t=0 scores lower because the handshake starts. So the still and the clip are one
licensed asset, and the still is the clip's poster, frame-for-frame.

### The wrong road, and the sign that was already up

The first implementation self-hosted it: transcode to H.264, upload the mp4 to
Prismic (which accepts it — `kind: "video"`, 5.7MB at 1080p), add a Link-to-Media
field, render `<video autoplay muted loop playsinline>`. It passed its tests.

It was wrong, and **the evidence was in this repo before the session started**:
`svelte.config.js` already lists `https://*.vimeocdn.com` under `media-src` and
`https://player.vimeo.com` under BOTH `script-src` and `frame-src`. Nothing on
this site had ever used them. A CSP provisioned for a service the site does not
use is a message from whoever wrote the fleet config, and it was read as
scenery. Tucker: _"we have this implemented already, check other repos for how
we do video."_

The fleet's version is `the-pointe-burbank`'s `VimeoBanner`, and it is carrying
two defects' worth of scar tissue that a fresh implementation cannot guess:

- **The reveal is gated on a playback heartbeat, not on a play event.** iOS and
  iPadOS fire an initial `play` for a muted background embed and then suspend
  it. A one-shot reveal uncovers a frozen first frame and leaves it. So progress
  events are treated as a pulse and a watchdog restores the poster after 2.5s of
  silence. The `background=1` embed speaks legacy Froogaloop, whose event is
  `playProgress` — **not** the player.js SDK's `timeupdate` — so both are
  subscribed.
- **The iframe is built only after a real interaction.** Vimeo's player sets
  Cloudflare's `__cf_bm` third-party cookie on load, which fails Lighthouse
  best-practices. An automated audit never taps or moves, so gating on genuine
  input keeps the cookie out of an audited load. `scroll` is deliberately not one
  of the events, because Lighthouse scrolls the page itself for a full-page
  screenshot.

And one that only matters because two embeds can share a page: a message is
trusted only when its origin matches exactly **and** `e.source` is this
component's own `contentWindow`. A sibling player posts from the same origin and
its beats would otherwise reveal a player that has not started.

`VimeoBackground.svelte` is that mechanism, ported with its test suite, minus
the poster and section wrapper — HeartHero owns the box.

### What is genuinely new here: an iframe cannot be `object-fit` cropped

VimeoBanner sidesteps the geometry by making its own section `aspect-video`.
HeartHero cannot: its stage is the comp's 1440×860 and on a phone it is taller
than it is wide. An iframe lays the embed out to its element box and letterboxes
inside it — and inside the heart, a letterbox bar is the green ground showing
through a hole in the photograph.

So the player is **sized**, not fitted, by `coverBox`, from the same stage
measurements `heartEndPct` already takes. The number worth keeping, because it
is the opposite of the intuition: the comp's band is **1.674**, which is
_narrower_ than the player's 1.778 — so the height matches at 860 and the
**width** spills to **1528.89**, 44.4px off each edge. Measured in the browser
afterwards: stage 1440×860, iframe 1529×860 at x=−44. A stage wider than 16:9
swaps the roles.

### Where the clip does not play, and why each is free

`shouldPlayHeroVideo` declines for **no JS** (the iframe is client-created, so a
scriptless render has no element and no request — nothing needed in app.html's
`<noscript>` block, the cheapest possible version of that rule), for **reduced
motion** (a ten-second loop behind the page's heading is what WCAG 2.2.2 is
about, and this site already lands reduced motion on the hero's final frame),
and **below 768px** (`HeroBackgroundImage` serves a face-aware `crop=faces`
portrait there; scaling a 16:9 player to cover 390×664 throws both faces away).
That threshold is the image's own `portraitMedia` breakpoint and a test reads
the slice source to pin them together — two numbers that both mean "is this a
phone" drift apart the moment one is edited alone.

Every decline shows the photograph the comp specified. So does a stalled player,
and a refused autoplay. There is no state where the hero is worse than it was.

### Verified by measurement, and one thing only a browser could answer

`pnpm verify` green: 74 files, **665** unit tests (631 before), 71 smoke, 0 axe
violations. The oEmbed check says the id is live and public — "homeHero",
960×540, exactly 16:9, 10s.

The unit tests cannot answer whether a CSS mask clips an **iframe** the way it
clips an `<img>`. Nothing in the spec made that obvious and guessing it would
have been guessing. Driven in a real Chromium against the dev server, injecting
the player into `.heart-mask` at two scroll positions: at `mask-size: 77.17%`
the clip is cut to a crisp heart edge with green ground outside it, and at
187.23% it is full-bleed under the scrim and the copy. It also proved the clip
was _playing_ rather than holding a poster — the frame on screen is the
handshake, which does not exist at t=0.

### Housekeeping

The self-hosted mp4 was deleted from the Prismic library (`DELETE
asset-api.prismic.io/assets/{id}`, 204) rather than left as a 5.7MB orphan, and
the Link-to-Media field was replaced by `vimeo_id` (Text) on the pushed model.
Both home documents carry `1226003530` in release `aqQovhEAAMd6oDpA`, unpublished.

Publish order does not matter: the code ignores an unknown field, and the field
without the code is inert. Either half alone still shows the licensed still.

---

## 2026-09-11 — A return typed into a name, and why it could not do the job (#72)

> Superseded in part by 2026-09-12 — The card was eating its own content, and
> "aligned" had been measured on the box.

Erik, on Discord: _"Any problem with inserting a line break between Holly and
Aldridge so that the leadership team name blocks all align?"_ Two of the three
leadership names wrap on their own at desktop width; "Holly Aldridge" does not,
so its role and address sat ~40px higher than the other two cards'. Tucker typed
a return into the name in Prismic and it rendered as a space — the field is
KeyText and HTML collapses a newline in text content. The ask was to make the
page respect it.

Two changes, and only one of them is the fix.

**The return is now respected.** `whitespace-pre-line` on the name heading, and
`.trim()` so a stray leading return cannot open a card with a blank line.
`pre-line` rather than `pre-wrap` because the stored value is literally
`"Holly \nAldridge"` — a space, then the newline — and `pre-line` collapses the
space while keeping the break. This is worth having on its own: where a person's
name breaks is editorial. No rule can work out `"Vince Speeg, MD, PhD"`.

**The return does not align the row, and measuring said so before shipping.**
With it in place and `pre-line` live:

|                 | Brooke  | Vilma | Holly | roles              |
| --------------- | ------- | ----- | ----- | ------------------ |
| desktop EN 1440 | 2 lines | 2     | 2     | 114 / 114 / 114 ✓  |
| phone EN 390    | 1 line  | 1     | **2** | 50 / 50 / **82** ✗ |
| desktop ES 1440 | 2 lines | 2     | **1** | 97 / 97 / **55** ✗ |

It fixed exactly one viewport in one language. On a phone it made Holly the odd
one out in the opposite direction, and Spanish — where nobody typed a return,
and where the names are the same but the roles are longer — was untouched.
**Which names wrap is a function of the viewport width and of the words**, so a
break chosen against one combination is wrong in the others. That is not a
defect in the break; it is the wrong kind of tool.

So the alignment comes from `sm:min-h-[2lh]` on the name: reserve two lines and
the role and the address hold their height whatever the name does. `sm:` because
that is where the cards first sit side by side
(`sm:w-[calc((100%-30px)/2)]`) — below it they are `w-full` and stacked, so
there is no neighbour to align with and reserving a line would only open a gap.
`2lh` is two of the element's own line-heights, so it tracks `t-stat` and
`t-label-lg` without restating either.

After that alone: desktop EN, tablet EN (700, two-up), desktop ES and phone ES
aligned; phone EN still 50/50/82, **and that was the typed return, not the CSS**.
Simulating its removal gave 114/114/114, 95/95/95 and 50/50/50, so the first
recommendation written here was to delete it.

Nicole then approved it — _"I'm fine with a hard return on Aldridge"_ — and she
is right on the axis she is answering: on a row of cards the return is what makes
the three name blocks _look_ alike, rather than merely line up. Reserved height
with a one-line name in it aligns the roles but leaves one card visibly emptier.
So the break is kept and **scoped to the same breakpoint as the reservation**:
`sm:whitespace-pre-line`. Below `sm:` the cards are stacked, every name already
fits on one line, and the newline collapses to a space — the browser default,
and the right answer there.

Measured after both: **every viewport and both locales aligned** — 114/114/114
desktop EN and ES, 95/95/95 tablet, 50/50/50 both phones — with the return left
in Prismic. No content change needed after all.

**One thing the same field being in two places caught.** The name also heads the
bio dialog (`aria-labelledby` points at it) and fills the card button's
`aria-label`. The break exists to align three cards in a row; in a single-column
dialog at a different type size it reads as arbitrary, and in an attribute it is
a newline nobody asked for. Both now take a one-line form. The accessible-name
spec does collapse whitespace, but a label we control should not be betting on
it.

---

## 2026-09-11 — /about did not open itself, and it was never about /about (#73)

Nicole, on Discord: _"does it still do the automatic open? I have to scroll for
my masks to open on both the homepage and about page… Checked it in incognito,
homepage does it but not about page."_

A fresh load of `/about` opens perfectly, which is what made this look like a
page-specific defect and is why it survived review. Measured on production, cold
context, 1440×900: `/` opens to 1152 and stores `vlf:hero-opened`; `/about`
opens to 1008 and stores `vlf:masthead-opened:/about`. Both fine.

The journey is what breaks it. Reproduced: load `/`, let it open itself to 1152,
click "Who we are". On arrival at `/about` **`window.scrollY` is 1557** — the
homepage's position, because a soft navigation mounts the new page before
`instantNavScroll` puts the scroll back. `runAutoOpen` settled its whole gate
synchronously in the mount effect, read that stale number against
`scrollY <= AUTO_OPEN_EPSILON`, concluded the visitor was already reading, and
returned `nothingToStop`. No timer, no listeners, **and no mark stored** — which
is the detail that identifies the cause: it declined rather than played. The
scroll then resets to 0 and the masthead sits shut at frame 0 for the rest of
the session.

The fix is to ask later, not to ask differently. `play()` already re-checked the
scroll — _"Re-checked rather than trusted: the beat is two seconds long"_ — so
the correct answer was being computed 2000ms after the wrong one had already
thrown the opportunity away. Now the mount settles only `alreadyPlayed`, the one
answer that cannot change inside the beat, and the full `shouldAutoOpen` runs at
play time against the scroll, the rect and the runway as they actually are.

That is also just the better question. "Is this visitor at the top and not
driving" is about the moment the page is about to be moved, not about two
seconds earlier — and in between, the page can be scrolled, resized, or still
settling from a navigation.

`documentTop` and `runway` were never affected, worth saying so nobody re-derives
it: `rect.top + window.scrollY` is scroll-independent, and so is
`rect.height - window.innerHeight`. **Only `scrollY` was stale.**

Verified by reproducing the journey against the fixed build — arrives at 1951
this time, opens to 1008, mark stored — and fresh loads of `/` and `/about` still
open unchanged. The regression test was checked against the old code the way a
gate should be: exactly one test fails without the fix, and it is the new one.

**An aside that is not a defect but contradicts a comment.** `runAutoOpen`'s key
is per path because _"/about and /donate both draw a PageMasthead"_. `/donate`
does not — it has one slice, `donation_form`, and no `.page-masthead` at all.
The per-path key is still right the moment that changes; the comment is just
describing a page that never arrived.

## 2026-09-12 — The card was eating its own content, and "aligned" had been measured on the box (#74, release `aqWR8xEAAJQHvjPw`)

Tucker: _"did we get holly aldridge to two lines? it doesn't look like it took
on the site."_

It had taken, in English. Production was already on `27e7888`; Prismic holds
`"Holly \nAldridge"`; the CSS ships `.sm\:whitespace-pre-line`; and counting
rendered line boxes — a Range over the text node, not the element's height —
Holly is two lines at every width from 640 to 1440. So the answer to the
question as asked was yes. Two other things fell out of going to look.

**The name box is not the name.** The previous entry (2026-09-11, #72) reports
"every viewport and both locales aligned — 114/114/114 desktop EN and ES". Those
were **box** heights, and `sm:min-h-[2lh]` guarantees them: a one-line name in a
two-line reservation measures exactly the same as a two-line name. On `/es/about`
at 1440 the three names are 2L, 2L and **1L** in three 84px boxes, because the
hard return was only ever typed into `en-us`. The roles line up; the name blocks
do not, which is the thing Nicole approved the return for. Below about 1280 it
hides itself — the card narrows until "Holly Aldridge" wraps on its own. Staged
as release `aqWR8xEAAJQHvjPw`, one field, awaiting a human publish.

The lesson is narrow and worth keeping: **a reservation makes the box a bad
witness for the thing it reserves for.** Measure the line boxes.

**And the card was cutting off its own content.** Leadership cards were
`sm:aspect-square` and `overflow-hidden`. Height follows width; width is a third
of the row from `md:` up; and the type inside moves the other way, because a
28px name and a 16px role wrap to more lines as the column narrows. The two
cross at about 1030px. Measured on production: at 1024 the first pixel goes, at
900 Holly loses 57px, at 820 — iPad portrait — 101px, and at 768 her card is
**126px tall holding 241px of content**, with her whole email address and most
of "Program Intake Services Coordinator (PT)" simply not drawn. Both locales.

It had been live since the cards were built and nobody saw it, which is not bad
luck. **The Playwright matrix runs 1280 and 390** (playwright.config.ts), and
those sit either side of the band: 1280 clears the content by 103px, 390 is
stacked one-up and takes its content's height. The screenshots in review were
taken at 1440. The band between the two cells was never anybody's viewport.

**Three fixes that don't work, since the fourth looks arbitrary without them.**
`sm:min-h-fit` computes to `fit-content`, and `fit-content` in the block axis is
`min(max-content, max(min-content, stretch))` — `stretch` here is the flex line's
cross size, i.e. the square. It resolved to the square and moved the card zero
pixels. `sm:min-h-max` fails for a blunter reason: **a box with an
`aspect-ratio` reports its intrinsic block sizes FROM the ratio**, so
`max-content` was also exactly the square. Both were measured, not reasoned —
`min-height: 400px` on the same element moved it to 400, which is what proves
`min-height` was being honoured all along and the keywords were the problem.

What works is to stop asking the box about itself. The row is now an
`@container` and the floor is `min-height` in `cqw`:
`sm:min-h-[calc((100cqw-30px)/2)] md:min-h-[calc((100cqw-60px)/3)]` — deliberately
the same expressions as the `sm:w-`/`md:w-` classes on the same element, so the
floor cannot drift from the shape it is a floor for. `aspect-square` is gone;
the square is now a minimum, not a ratio. 1440, 1280, 700 and 640 still measure
square to the pixel; 390 and 600 still take their content's height, which is
Nicole's 2026-09-09 note and still the right answer there; 768–1100 grow to fit
and stay uniform across the row. `container-type` is safe on the `<ul>`
specifically because it brings `contain: layout`, which would trap a
fixed-position descendant — and the bio Modal renders at the end of the
component, outside ContentBand entirely.

The gate walks 1280/1100/1024/980/900/860/820/768/700 on both locales and fails
on the old code with 21 findings. It lives in `pages.spec.ts` rather than
`rendering.spec.ts` because it has to set its own viewports, and that file's
whole contract is that nothing in it does.

**A belief corrected, and it is the one worth carrying.** #72 read Nicole's
2026-09-09 note — _"Height of the box matches height of content instead of being
a perfect square. Too much real estate for the names"_ — as a phone-only
complaint and scoped `aspect-square` to `sm:`. That was half the note. The same
fixed ratio is wrong at the other end for the mirror-image reason: in the
three-up band the square is too **small**, not too big. One `aspect-ratio` was
producing both defects, and the second one was invisible because it hid behind
`overflow-hidden` instead of leaving a gap.

**What was NOT changed, and why.** The board grid is ragged — at 1440 "Jennifer
Milton, MBA, BSN" takes three lines against Vince's and Bruce's two, dropping
her role line 25px below theirs, and by 900px both Vince and Jennifer are at
four. This was offered as a fix and measurement talked it out of being one. The
comp (`5312:1214`, pulled with `scripts/figma-compare/pull-figma.mjs`) draws
those cards with **headshots**, an 18px uppercase name under a photograph, in
hug-height frames of 87px and 113px centred against each other — and its own
role lines land at y=2348, 2335 and 2341, so they are not aligned there either.
`headshots` is off for launch, so the site renders a card the comp never drew,
at 36px instead of 18px. There is no comp answer to match, and inventing an
alignment the design never had is a decision for Nicole, not a defect fix. The
cards clip nothing (every overflow measurement negative), so nothing here is
broken; it is a question, and it is left open on purpose.

## 2026-09-15 — The four `use:` actions have their teardown tested, not just their maths (#77, `a5adf2a`)

Closes #58, the last of the three issues the 2026-09-05 mutation audit filed.
The 107 survivors across `animateIn`, `companionRun`, `stickyCover` and
`trapFocus` were never a gap in rigour — they had a shape. The geometry that
took nine PRs to get right is well killed; what nothing asserted was that any
of it is ever taken down. Every listener and observer these actions attach was
attached under test and released under no test at all. On a site whose whole
premise is client-side navigation between prerendered pages, that is a leak on
every navigation, and axe, svelte-check and the smoke suite are all blind to
it.

Each action now has one teardown `describe` asserting the release, not merely
that a release happened: the handler removed from `window` or `document` is
compared by reference to the one that was added, the observers are checked
against the targets they were given (`companionSticky`'s watches the run and
not the section it is attached to; `stickyCovers`' footer observer watches the
footer and nothing else), and the re-entrant case is covered — an `update()`,
or a slice-zone change through the MutationObserver, must leave one observer
rather than two. Where a spy could be accused of proving only itself, there is
a second assertion that does not use it: after `destroy()`, a real `resize`
event on `window` must write nothing back.

**The belief that turned out false, and it is the valuable line here.** The
issue lists "`new ResizeObserver(...)` replaced with `undefined` — survives"
as a missing assertion. It is not. **jsdom ships no `ResizeObserver`**, and
both `companionSticky` and `stickyCovers` guard on `typeof ResizeObserver ===
"undefined"`. Nothing was ever constructed, so there was nothing for a mutant
to change: the entire observer half of two actions had run its `undefined`
branch in every test this repo has ever executed. Stubbing one in is what made
the branch reachable, and that single change — not the teardown assertions —
accounts for 9 of `stickyCover`'s 23 newly-killed mutants (the construction at
`:184`, the section filter at `:252`, the footer observer at `:264`–`:267`) and
2 of `companionRun`'s 4. Roughly 40% of the win came from making the code run
at all, and anyone reading the score movement would otherwise over-invest in
the assertions.

Measured, on the four source files only, baseline taken on an untouched
`origin/main` worktree at `7118092`: **78.80 → 85.00**, +31 killed, −31
survivors, 0 regressions. `stickyCover` 69.27 → 80.49 (63 → 40), `companionRun`
81.25 → 89.58 (9 → 5), `animateIn` 83.50 → 85.44 (17 → 15), `trapFocus` 88.19 →
89.58 (17 → 15). 500 mutants, about two minutes a run.

**The instrument was wrong before the system was.** `#58` tells you to verify
with `npx stryker run --mutate 'src/lib/actions/*.ts'`, "under a minute". That
command is wrong: the CLI `--mutate` flag REPLACES the `mutate` array in
`stryker.config.json` rather than narrowing it, so the config's
`"!src/**/*.test.ts"` exclusion is dropped and Stryker mutates the test files
too — 8 files, 1,384 mutants, and its own estimate was 50–90 minutes. It was
caught only because the log said "Found 8 of 312 files" where four sources were
expected. Name the files instead. The same trap is now written down in
docs/mutation-audit.md, because the next person will copy the command out of
the issue.

**Every assertion was shown red before it was trusted.** Sixteen of seventeen
mutations — each teardown line deleted or guard forced in turn, the mutation
diffed to prove it applied, the restore verified — went red on the assertion
that names them. The seventeenth did not, and is reported rather than quietly
dropped: `trapFocus`'s `if (active) return` cannot be killed, because
`update()` calls `activate()` only on a false→true transition, so `active` is
always false when it runs. Its mirror in `deactivate()` _is_ reachable, since
`destroy()` calls `deactivate()` unconditionally — which is exactly why that
one died and this one could not. The pair at `:157`/`:158` survives for the
same reason: a spurious `activate()` is a no-op _because_ of the guard, so the
transition logic and its guards mask each other. Four equivalent mutants and
`trapFocus.ts:137`'s restore-focus guard (focus restoration, not teardown) are
left open on purpose.

Two smaller corrections to the issue's own list. `host?.style.removeProperty
("--footer-h")` was never surviving as a deletion — the existing footer test
already killed it; only the optional-chaining variant survived, and still does.
And the baseline re-measures at 106 survivors rather than 107, the difference
being a `Timeout`, which Stryker counts as killed and which varies run to run.

What was deliberately not done: the Playwright smoke suite and the axe audit
were left to CI rather than run locally, so no browser was opened for this
work; and no action source was changed. This PR is tests plus documentation —
if a teardown here is actually broken, that is now a failing test rather than a
silent leak, which is the whole point.

## 2026-09-29 — Launch day: Holly off /about, the domain onto Turnstile, and GA4 in (release `arv2jRIAAI8wQzuS`, branch `claude/zen-euler-tdix5o`)

Brooke's green light came with one condition: take Holly Aldridge off the About
page, because she moved from employee to temporary contract. The removal went
into a Prismic release as two item deletes, one per locale (the leadership
`person_grid` in `about` en-us and es-mx), and `diff_release` showed nothing
else changing. It was published over MCP on the operator's explicit "publish
it" — a departure from this file's standing "publishing is a human step" rule,
made by the operator, not by the session. Two consequences worth knowing: the
leadership row is now two cards in a three-up grid, so from 768px there is an
empty third slot; and `intake@vidalegacy.org` was printed only on Holly's card,
so it now appears nowhere on the site. The operator decided it does not need
listing anywhere else.

**A belief corrected on contact.** The session told the operator nothing would
rebuild the site after a Prismic publish, because nothing in this repo
documents a hook. Netlify's deploy list said otherwise — three production
deploys titled "Deploy triggered by hook: Prismic publish", the last at 17:44
UTC. The hook lives in Netlify and Prismic settings, not here, so reading the
repo could never have found it.

**Turnstile.** "Site Forms 3" held one hostname of ten, the staging host. The
apex and `www` went on through `PUT /challenges/widgets/{sitekey}` with every
other setting sent back unchanged (the read-back confirmed mode, region and
clearance level untouched, and the sitekey is the same). The staging host stays
on the list. After DNS, the operator confirmed in an ordinary browser that
`cf-turnstile-response` fills on vidalegacy.org — the one check automation
cannot make (security.md, the 600010 note).

**The cutover needed one more build than it looked like.** With the domain on
Netlify, https, http→https and www→apex (301) all worked, but canonical,
`og:url`, hreflang, all 8 `sitemap.xml` entries and `robots.txt` still named
`vida-legacy-foundation-rd.netlify.app`. The origin is baked in at build time
from Netlify's `URL` (svelte.config.js, `prerender.origin`), and adding a
domain does not trigger a build. One API-triggered build (queued 18:39:46, ready
18:40:12) switched every one of them.

**The site record, and why the cockpit could not see it.** The Turso row was
`building`, carried the netlify.app URL, had no report recipients and no header
image. The cockpit shows only `maintained` and `launching`
(`isDashboardVisible`), so a building site is invisible there — not a defect, it
just surprised the operator. The operator set status `launching`, the URL and
`To: brooke@vidalegacy.org` from the dashboard. The header image was generated
and reviewed locally, but `header-image --write-back` and `launch` were both
refused by the session's permission classifier, so the Launch draft, and with it
the flip to `maintained` that starts client notifications, is still the
operator's to run.

**GA4, and why not the pasted snippet.** The operator supplied the standard
gtag block for `G-34GXWCZ315`. Pasted into `app.html` it would half-work: the
CSP issues nonces without `'unsafe-inline'`, so the inline config block is
blocked on server-rendered routes and survives on prerendered ones only while it
sits above the head placeholder (measured in reddoor-maintenance's
2026-09-22 fleet-analytics design). That design's answer is an `initAnalytics`
export from `@reddoorla/maintenance`, which has not shipped (0.101.0 has no such
export), so `$lib/analytics` implements the same contract locally: off without
a measurement id, off unless the hostname is exactly the production host,
idempotent, and the `gtag` shim pushes the live `arguments` object, which gtag
needs. It reads `analytics` from `site-config.json`, as the design specifies,
so swapping to the package is a one-import change. CSP gained
`www.googletagmanager.com` in `script-src`, and `*.google-analytics.com` /
`*.googletagmanager.com` in `img-src` and `connect-src`, plus
`*.analytics.google.com` in `connect-src` — Google's documented GA4 set, which
is a superset of the design's step 3 (it leaves `googletagmanager` out of
`connect-src` and `img-src`). The host gate is an exact match on
`vidalegacy.org`; `www` never serves a page, it 301s. Seven unit tests, and the
two that matter most were shown red first: deleting the host check fails two
tests, and deleting the duplicate-loader check fails one.

**The test environment, honestly.** The first `pnpm verify` stopped at the axe
step with "a11y: no results written". That was not this change: Playwright 1.63
wants chromium build 1243, and the container had 1194 and 1234. The passing run
used a temporary symlink from 1243 to 1234, removed afterwards: prettier, eslint,
svelte-check, build, 0 axe violations across 10 routes, 724 unit and 73 smoke
tests. CI runs on its own browsers. That same run logged one CSP report that
predates this change — `use.typekit.net/noj4tji.css` blocked under `connect-src`
on `/dev/a11y-fixtures` — and it is left alone here.

**Later the same session, with auto mode off and each command approved by the
operator.** The GA4 property id `556595961` went onto the row (the operator's
first number, `15868715457`, was the web data stream id — eleven digits, not a
property). `header-image --write-back` stored the plate (0.66 MB). `launch`
still stopped, but no longer on the classifier: its bootstrap step,
`self-updating`, cannot run from a cloud session. First it failed on `GITHUB_TOKEN not set`,
because `gh auth token` is asked with `GH_TOKEN` stripped and the container's
`gh` is not logged in. With the token passed through it got as far as branch
protection: the session's GitHub integration cannot read
`branches/main/protection` ("Resource not accessible by integration", 403), and
the proxy refuses the PUT ("Write access to this GitHub API path is not
permitted through this proxy"). Nothing changed — the checkout stayed on its
branch, clean, with no `maint/*` branch — and `launch` has to run from the
laptop. The live settings it would have checked read fine over REST: repo
auto-merge is off, and the `main: reviewed changes only` ruleset is active.

That run exposed a defect in reddoor-maintenance, not in this repo:
`branchProtectionContexts` (`src/github/gh.ts`) returns `[]` on any non-zero
exit, not only a 404, so a refused READ reads as "no protection configured",
and `protectBranch` then PUTs a protection of just the fleet's required check
with `required_pull_request_reviews=null`. Here the write was refused too, so
it cost nothing; with admin rights and a failing read it would silently
replace `main`'s protection.

Still open: `launch vida-legacy-foundation` from the laptop (URL, status,
recipient, header image and property id are all on the row), then approving and
sending the draft, which flips the site to `maintained`.

## 2026-09-29 — The heart mask was the LCP's last request, and preloading it alone moved nothing (#84)

> Superseded in part by 2026-09-29 — Measured on production: gtag was already late, and LCP waits on hydration.

The entry above ends with `launch` still to run from the laptop. It ran; the
Launch draft was approved in the dashboard and is the only approved-unsent
report in the fleet, so it goes to VLF's point of contact in the 09:23 UTC
daily-reports run on 2026-09-30. On the fleet record the name became
`Vida Legacy Foundation` (it had been the slug, and the test email read
"vida-legacy-foundation is live"), the URL lost its trailing slash, and the
Netlify id and `sc-domain:vidalegacy.org` went on.

**Three different Lighthouse numbers, and only one of them comparable.**
`launch` stored 52 / 100 / 100 / 61. It audits a local Vite dev server, because
a `launching` site has no `deployedUrl` (reddoor-maintenance's
`src/audits/lighthouse.ts`); that is a defect over there, filed as a task. A
single run of Lighthouse's default mobile profile against production gave
72 / 100 / 100 / 100, and that went onto the record first, which was also wrong:
the fleet measures deployed sites with the desktop preset, devtools throttling,
`uses-http2` skipped and 3 runs averaged. Measured that way production was
85 / 100 / 100 / 100, and that is the baseline now on the Launch row and on
`site_health`.

**What gated LCP.** Lighthouse names `div.heart-mask` as the LCP element, not
the photograph inside it: a masked element paints nothing until its mask image
arrives, and `/heart-mask.png` (23 KB) is referenced only from CSS, so it is
requested after every render-blocking stylesheet. On production (3 fleet-style
runs) the preloaded photo was done by 570–938 ms, the mask started at 754–1066
ms and ended at 1199–1473 ms, and LCP followed at 1458–1849 ms.

**Belief corrected: this was bandwidth, not discovery.** The first change
preloaded the mask (`fetchpriority="high"`, and `crossorigin="anonymous"`,
because CSS masks are fetched in CORS mode and a no-CORS preload is not reused).
A/B, 5 interleaved runs each, deploy preview against the netlify.app host
(which serves `main` and, like the preview, loads no gtag, so the comparison is
like for like): the mask's median start moved from 797 ms to 319 ms, and LCP
did not improve — median 1342 ms before, 1456 ms after. The breakdown said why:
load delay fell from ~600 ms to ~50 ms and load time rose from ~340 ms to
~900 ms. The mask finished when it had before; it just shared the pipe longer.

What was sharing it: two off-screen photos, `child-hospital-clinician` (34 KB)
and `mother-daughter-embrace` (49 KB), requested at High priority from ~250 ms.
`HeroBackgroundImage` put `fetchpriority="high"` on every `<img>`, including the
`preload={false}` instances its own comment calls below-the-fold or secondary,
and a test asserted exactly that, with no reason given. The image now follows
`preload`: the one preloaded hero keeps high priority, and every other instance
is `loading="lazy"` at default priority.

Second A/B, same method: the off-screen photos moved from 249–560 ms to
3761–4217 ms; the mask's median end from 1380 ms to 1196 ms; LCP median
1443 → 1392 ms and mean 1710 → 1408 ms, the worst run 2582 → 1605 ms;
performance median 86 → 89 and mean 84 → 87. The mask was requested exactly
once in all ten preview loads.

**Honest accounting.** The gain is modest and mostly in consistency, and it
came from lazy-loading, not from the preload the PR started with. The preload
earns its place only in combination. Runs are noisy: one baseline run hit
2582 ms, so read the medians.

**Not measured yet.** `initAnalytics` now queues `js` and `config` at once but
appends Google's loader after `load`, when idle. Neither the preview nor the
netlify.app host loads gtag (the host gate), so its effect can only be read on
production after merge. The mobile trace had put gtag at 173 KiB and about
230 ms of main-thread blocking.

**Docs.** `CLAUDE.md` now states the launched state and three new rules
(Turnstile hostnames, GA through `$lib/analytics`, the mask preload);
`docs/security.md` gains the GA section and `docs/rendering.md` the mask's
critical path.

Also found in passing: this session's container cannot reach `web.archive.org`
(the tunnel is reset during TLS; `archive.org` answers), so whether an older
site on this domain left inbound links that now 404 is unchecked.

## 2026-09-29 — Measured on production: gtag was already late, and LCP waits on hydration (`e4af59e`)

Corrects part of the entry above, which could only guess at the gtag change.
#84 deployed to production at 20:42 UTC and was measured with the fleet's
settings (desktop preset, devtools throttling, 5 runs), against the 3 runs taken
at 19:33 before any of it.

**Analytics still works, deferred.** In a real browser `load` fired at 2082 ms,
`gtag/js` was requested at 2088 ms, and a `g/collect` hit with
`tid=G-34GXWCZ315` went out at 2451 ms. No console errors, so the CSP hosts
cover gtag's follow-up `googletagmanager.com/a` requests too. The mask was
requested once, at 627 ms, through the preload.

**Belief corrected: deferring gtag bought almost nothing on desktop.** The entry
above called this keeping 173 KiB "off the critical path". But `initAnalytics`
runs in a layout `$effect`, which only fires after hydration, so gtag was already
requested late: 1421–1810 ms before, 1290–1855 ms after. Median TBT went from
17 ms to 14 ms, which is noise. Any real value is on slow phones, where
hydration and `load` sit further apart, and that is unmeasured.

**Production, before → after, excluding one stalled run:** performance mean
85 → 86, LCP median 1617 → 1506 ms, accessibility, best practices and SEO still 100. That is consistent with the preview A/B (median 86 → 89) and no stronger.

**The stalled run, and what it showed.** Run 2 scored 61 with a 17.3 s LCP. One
1 KiB app chunk, `_app/immutable/chunks/CuBT3zgz.js`, took 16.9 s to download,
about two minutes after the deploy; the proxy logged no failure for the host, and
the other four runs did not repeat it, so its cause is unknown. It is not this
change's logic. What it revealed is worth more: first paint was on time (1.4 s)
and the mask had long arrived, yet LCP landed 100 ms after that chunk did. So the
home page's LCP waits on something hydration unblocks, not only on the mask and
the photo. The likely candidate, unproven: the heart's rendered size is set from
the client (`--heart-size`), and a larger heart after hydration is a new, larger
LCP candidate. If that holds, the next real lever is an SSR heart size that
matches what hydration computes, not any further preloading.

## 2026-09-29 — Form-error text darkened to red-700 so it passes AA on beige (PR for review)

A reddoor-maintenance worker session, on the operator's decision of 2026-09-29
(fix the design and exempt axe's blend-mode crash in the gate). The error line
under a field (`Field.svelte`) was `text-red-600`, `#e7000b` in Tailwind 4.3,
which is **4.41:1** on the `#fdf5e8` beige: under the 4.5:1 AA needs for
`text-sm`. `text-red-700` (`#c10007`) is **5.93:1** there, and 6.42:1 on white.
One class on one line. The border, the summary box and the required asterisk
are untouched.

It was invisible until the gate could see the fixtures. Before 0.102.0, axe
threw on the palette's `oklch(… 0 none)` tokens and skipped contrast on
`/dev/a11y-fixtures` without a word. With the palette's 13 `@theme` lines
applied locally, the gate measured 109 contrast nodes there and named
`#s13-error` and `#s14-error`.

Measured with this site's own `pnpm test:a11y`, on a packed build of the
reddoor-maintenance branch that makes axe's plus-lighter crash "not measured",
with the palette lines applied locally and not committed:

- `text-red-600` (control): **fail**, `color-contrast on a11y fixtures`, the two
  nodes above.
- `text-red-700`: **exit 0**, 0 violations across 10 routes. `/` and `/es` each
  have 1 element not measured for plus-lighter (`span[aria-current="true"]`),
  and 24 contrast nodes are measured on each.

Without the palette lines, this branch is still red for the palette alone:
`rule-errored on a11y fixtures` (`oklch(0.205 0 none)`). That fix is kept out of
this PR on purpose; the operator's PM session has it ready.

## 2026-09-30 — Tailwind's none-hued palette gets explicit hues so axe can measure contrast (reddoor-maintenance BACKLOG 23/29)

Tailwind 4.3.3 writes 13 palette tokens with a `none` hue: every
`neutral-*`, plus `zinc-50` and `mauve-50`. Browsers render `none` as 0, but
axe-core cannot parse it. From @reddoorla/maintenance 0.102.0 (#916), contrast
that axe could not measure fails the a11y gate. `@theme` now overrides those
13 tokens with the same lightness and chroma and a hue of 0. The values are
copied from this repo's installed `tailwindcss/theme.css`, and they are the
same lines as 29-navy#58. Chroma is 0, so the hue changes nothing on screen.

Measured with this site's own `pnpm test:a11y`, on `main` (which includes #86's
`text-red-700`) plus a packed build of reddoor-maintenance#1014:

- Without these lines the gate fails `rule-errored on a11y fixtures`, because
  axe cannot parse `oklch(0.205 0 none)`.
- With them it exits 0, with 0 violations across 10 routes. The fixtures
  measure 109 contrast nodes, `/` and `/es` 24 each. One element on each of
  `/` and `/es` is named as not measured for `plus-lighter`.

## 2026-10-04 — Off Slice Machine, onto the Prismic CLI (reddoor-maintenance#1090, `claude/prismic-cli`)

Phase 4 of the fleet migration (reddoor-maintenance
`docs/prismic-migration-plan-2026-10.md` §9), ported from reddoor-starter#166
and following 29-navy's port, the nearest relative: a starter site with
`kit.csp`, a hook that sets X-Frame-Options, and netlify.toml's `/*` block.
Slice Machine is deprecated by Prismic since 2026-09-18; models are now edited
in the Type Builder and the generated files come from `pnpm prismic:gen`.

**The simulator could not be framed, twice over.** `kit.csp` sends
`frame-ancestors 'self'` and the hook sends `X-Frame-Options: SAMEORIGIN` on
every server-rendered response. But `/slice-simulator` was not server-rendered:
the root layout's `prerender = "auto"` let the build write
`slice-simulator.html`, so in production neither the hook nor a CSP header
reached it (a prerendered page's CSP is a `<meta>`, which cannot carry
frame-ancestors), and netlify.toml's `/*` block gave it SAMEORIGIN. Measured on
vidalegacy.org before the change: `/slice-simulator` and `/` both carried
`x-frame-options: SAMEORIGIN` from the edge cache with no CSP header;
`/contact` and `/health` (functions) carried SAMEORIGIN and, on `/contact`,
`frame-ancestors 'self'`. So the route is now `prerender = false`, and the hook
drops X-Frame-Options on it and replaces frame-ancestors with
`'self' http://localhost:* https://*.prismic.io https://prismic.io`. From
`vite preview`, before and after: `/` and `/about` send neither header
(prerendered; vite preview does not apply netlify.toml), `/health` sends
SAMEORIGIN, and `/contact` and `/es/contact` send SAMEORIGIN with
`frame-ancestors 'self'`, both times. The
simulator's CSP is otherwise identical to `/contact`'s. The prerendered set
went from eight entries to seven.

**What the live check cannot yet show.** Every server-rendered response here
passes through the hook, which sets SAMEORIGIN itself, so this site has no
control route proving netlify.toml's static header stays off a function
response. caltex-landing measured exactly that on 2026-10-04 (its `/health`, a
function with no hook, carried none). The first deploy of this branch is the
authority: `curl -sSI https://vidalegacy.org/slice-simulator` must show no
X-Frame-Options.

**A hook test that could not fail.** Ported as-is, the starter's framing tests
stayed green with the hook's `X-Frame-Options` delete removed: nothing upstream
of the hook sets that header, so the delete is defensive. A case with an
upstream `X-Frame-Options: DENY` now goes red on that mutant. Seven other
mutants (listed in the PR) each turned a gate red.

**No stale model, two stale comments.** The regenerated types export the same
77 names as the Slice Machine file and the slice index maps the same 17
components. Formatted alike, the two files differ only in doc comments the old
file had not caught up with: DonationForm's variation description (the
"either two buttons out… or the on-page form" wording that came with the
hidden-form change) and the display names of the OnDark and OnCream variations
of CtaBanner, LeadText and SectionGrid, which the models spell with a space.
svelte-check: 0 errors before and after; `prismicio.ts` already imported the
types by relative path, so fixing the four paths kept them in the program and
`src/app.d.ts` needed nothing.

The nightly drift sweep read this site's 18 models as matching Prismic at
`b99cce9`, the base of this change, so nothing was owed to Prismic first.
Removing Slice Machine also leaves `pnpm-workspace.yaml` overriding `uuid` and
allowing builds for `@scarf/scarf` and `protobufjs`, none of which is in the
lockfile any more; left alone here.

## 2026-10-04 — The simulator leaves the public pages' bundle; an encoded path gets the simulator's framing (#90)

Ported from reddoor-starter#168, following caltex-landing#70. The starter's entry records the four bundle fixes that failed before this one. The simulator route imports `SliceSimulator` from the `@prismicio/svelte` barrel, which statically re-exports it, so Rolldown put the simulator into the barrel's shared chunk and every page that renders a `SliceZone` loaded it. `scripts/prismic-barrel.ts` declares that re-export-only module side-effect-free, and `SliceZone` is then bound directly.

Measured from the build manifest as each client node's static-import closure, gzipped, `main` → branch: home and `[uid]` (every Prismic page in both locales) went 57,710 → 53,767, and `/dev/a11y-fixtures` went 150,845 → 146,494. Each reached the simulator chunk before and none does after. `/slice-simulator` went 57,809 → 58,408 and now carries the code in its own node. The root layout (63,598) and `/contact` (48,303) never reached it.

The hook asked `isCmsFramedRoute(event.url.pathname)`, the raw path, while SvelteKit routes on the decoded one. From `vite preview` of `main`, `/slice%2Dsimulator` and `/slice%2dsimulator` rendered the simulator with `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'`. That failed closed, but it was the wrong route test. The hook now asks `event.route.id`, and both encoded paths answer like `/slice-simulator`.

Vitest's `include` here is `src/**` only, so the starter's `scripts/prismic-barrel.test.ts` lives at `src/prismic-barrel.test.ts` and imports the plugin without an extension. A `.ts` extension fails `svelte-check`, because this tsconfig does not set `allowImportingTsExtensions`. `vite.config.ts` imports it the same way. The upstream X-Frame-Options test keeps its intent. It now gives the simulator and an ordinary page their route ids, and with the hook's delete removed it still goes red. The smoke control is `/contact`, a server-rendered 200; `/privacy` is a 404 here.

Against a `main` build, the ported tests failed 4 of 18 in vitest (the bundle check, the encoded path, the null route and the exact match) and 2 of 4 in the new smoke spec (both encoded paths). On the branch, all of them pass. With the plugin removed and the site rebuilt, the bundle check fails. With the hook back on the pathname, two of the hook tests fail.

## 2026-10-12 — SvelteKit 3 and adapter-netlify 7 on `staging`, and the staging flow (#98, #100; promotion #101)

This repo is the pilot for two of the operator's 2026-10-12 decisions (reddoor-maintenance Operator decisions 113 and 116). One is the fleet's kit 3 migration. The other is the feature → staging → main flow (reddoor-maintenance#545). `staging` was cut from `main` at `fa46e29`, and Netlify now builds branch deploys for `main` and `staging`, at `staging--vida-legacy-foundation-rd.netlify.app`. `main-gate` (#98) and the migration (#100) landed on `staging`. Only the operator merges the promotion, #101.

**Three things in the kit 3 port were vida's own, and one hid from the unit suite.**

- **The `lang` matcher.** Kit 3 takes a matcher's return value as the param, and only `undefined` is no match. `isLangPrefix(param)` lifted as written returns `false` for `about`, and kit 3 accepts that as a match.
- **`src/params.ts` imports `./lib/locale.ts` by relative path, with its extension.** With `$lib` there, the build failed (`Cannot find package '$lib'`) while all 765 unit tests passed: kit loads that file outside Vite's aliases, and vitest resolves `$lib` anyway.
- **Origins on prerendered output.** `robots.txt`, `sitemap.xml`, the layout's hreflang and the organization JSON-LD read `url.origin` on prerendered output. Kit 2 filled that from `prerender.origin`. Kit 3, with `paths.origin` deliberately unset, would have shipped `http://sveltekit-prerender/sitemap.xml` in production's `robots.txt`. All five now go through `siteOrigin`. Built with `URL` set, no `.html`, `.xml` or `.txt` carries the placeholder; with the layout reverted, six did.

**One test only skipped locally.** `src/prismic-barrel.test.ts` read kit 2's generated path, so `built` was false. Its skip guard refuses only in CI, so locally it skipped rather than failed, and CI caught it.

**`main-gate` took two review rounds and the operator's word.**

- **Round 1:** a commit's author is only an email, and the bot's is published in `renovate.yml`. Commits must now be committed by `web-flow` and verified, and files are limited to manifests.
- **Round 2:** a writer can have GitHub sign a bot-authored commit (`PUT contents` with an author override). The gate now reads the repository activity log for who pushed.
  - It reads back only to the branch's latest `branch_creation`, because Renovate reuses branch names. `renovate/npm-sharp-vulnerability` carries a human `branch_deletion` from 09-16 from an earlier life of that name.
  - Renames count under both names.
- The operator answered: fix and land, no third round.

**Smoke on staging, with production as the control.** The fleet Playwright config always starts a local server. A throwaway wrapper pointed it at each URL, with Playwright's bundled Chromium, because this repo's pinned Playwright wants a headless shell the cloud image lacks.

- The first run failed every test on both targets. The browser had never launched, so the instrument was broken, not the site.
- Fixed, both runs gave 68 passed, and the same 6 failed on both. Those 6 load `/dev/a11y-fixtures`, which is never deployed.

**Docs.** `docs/STARTER.md`, `docs/security.md` and `docs/NEW-SITE.md` pointed CSP edits and the origin at `svelte.config.js`, which no longer exists. They point at `sveltekit.config.js` now; the journal's older entries stay as written.

## 2026-10-20 — `@prismicio/svelte` 3 on `staging`, and a smoke test that makes the simulator render a slice (#119)

Renovate's bump (#113) was red on `svelte-check`: `'$$_rotalumiSecilS0.$$slot_def' is of type 'unknown'` at `<SliceSimulator let:slices>`. 3.0.0's `SliceSimulator` renders `{@render children?.({ slices })}` and has no `<slot>`, while 2.2.x has only the slot, so no page works on both and the fix ships with the bump. The page now uses the `children` snippet, which erp-industrial already had. That is why its own bump (erp-industrial#75) was the one green PR in the fleet.

**What else 3.0.0 changes**, read from the published `dist` (2.2.2's is byte-identical to 2.2.1's):

- `PrismicImage` derives a missing `height` or `width` attribute from the aspect ratio. No `PrismicImage` here passes either alone.
- The kit `PrismicPreview` moved from `invalidateAll` to `refreshAll`. This site renders its own `$lib/components/PrismicPreview.svelte`.
- The rest is formatting.

**The defect that hid it.** The existing simulator specs checked only framing headers. A simulator that mounts and renders nothing passed all of them, and that is exactly what v3 does with the slot form.

The new test:

- serves a host page at `https://simulator-smoke.prismic.io/` through `page.route`. Outside dev, `@prismicio/simulator` accepts its handshake only from Prismic's https origins; `vite dev` skips that check.
- grants it Chrome's `local-network-access` permission;
- runs the library's `ready` / `connect` / `setSliceZone` handshake;
- asserts that a `stats_band` with a filled CTA (so `PrismicLink` runs under v3) renders inside `.slice-simulator--root`.

**Belief corrected on contact.** The test's first version failed on the known-good v2 page. Chrome blocks a public origin from framing localhost (`ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`) until the permission is granted. The instrument was wrong, not the site.

**Measured.** The test passed on v2, went red on v3 without the fix, and went red when the snippet was renamed: the handshake still returned 200, but no slice rendered. Driving the PR's Netlify deploy preview through the same handshake rendered the slice on a production build, where the origin check is live.

The starter carries the same slot form: reddoorla/reddoor-starter#195.

## 2026-10-21 — `main-gate` waits for the activity feed to reach the PR head (`claude/main-gate-activity-retry`, into `staging`)

`main-gate` proves that only `reddoor-renovate[bot]` pushed to a fast-track branch by reading the repository activity feed, and that feed is eventually consistent. On 2026-10-21 it listed nothing 22–24 seconds after Renovate created the branch for reddoorla/la-homelessness-initiative#65, a vite security patch, so the gate failed closed and the PR sat red until it was re-run by hand. The file here is now reddoor-maintenance's template from reddoorla/reddoor-maintenance#1625, byte for byte. It trusts the feed only once the newest entry is the PR's head commit and the feed lists a `branch_creation`, reading again for up to 60 seconds before it fails closed. Retrying merely until the feed was non-empty was the first draft, and review rejected it: a partly filled feed could show Renovate's creation without a stranger's later push. The stranger-pusher check is unchanged. `pull_request_target` runs `main`'s copy, so this takes effect at the next promotion. The test, the mutations and the live dry run are in reddoor-maintenance's `docs/journal/2026-10-21-1440-main-gate-activity-retry.md`.

## 2026-10-27 — The tests stop pinning design values, and the contrast checks run the real cascade (#127)

The fleet test audit (reddoorla/reddoor-workspace `audits/2026-10-26-fleet-test-audit/report.md`) found this site had more gate tests pinning design values than any other: class lists, px, exact lockup paths, a rule count of 13 in `app.html`. Each was a fence around a choice a human is entitled to make, so each was a CI round trip waiting to happen. The audit ran a reviewer's mutant against every removed or weakened assertion and sorted the 70 rows: 44 pinned a design value and 4 guarded something no visitor can see, so those 48 go. 22 were real catches, nearly all colour contrast, and every one of them is back as an assertion about what a visitor sees. That sort was not complete: review 1 found four more contrast guards among the removed rows, which went with nothing in their place (see below).

**The catches.** The class pins had been the only check that the nav's lockup, its menu button and its EN|ES toggle stay visible on each of the site's grounds. Swap the default hamburger to cream and the site's only navigation control is cream on cream, 1:1, on every cream page and every scrolled bar; nothing else in the suite noticed. Now the bar is rendered in each tone, with and without a translation, and everything on it is measured against the ground that tone was chosen for (cream, PageMasthead's #172303, HeartHero's #9cbf5b): the menu button and the toggle's outline at 3:1, the toggle's 10px labels at 4.5:1, the marked locale's pill at 1.5:1 against the ground so it shows which language is on. The lockup is a logotype, which WCAG exempts, and the comp itself draws it cream on the green hero at 1.94:1, so there it only has to stand off the ground (1.5:1); on the other grounds it holds 3:1, because it is the home link's only content. Its colour is read from the shipped SVG (the fill most of its paths use), not from the file name. Once scrolled, the bar needs a ground of its own at alpha ≥ 0.9, measured with night blue showing through it. Hidden on a phone means `--tw-translate-y` is negative, i.e. moved up, not over the content. CtaBanner holds heading and button at 4.5:1 and the outline at 3:1 on every `background` option, read from its `model.json`; LeadText's default variation, the onCream Testimonial and every PersonGrid card hold 4.5:1 for their own text on their own ground; a PersonGrid card that clips its overflow may take no `aspect-ratio` or `height` at any breakpoint; the bio trigger is absolutely positioned at inset 0 in a relative card.

**The helper, and the hole in it.** These all go through `src/test/theme-contrast.ts`. The audit's first version of it read the token off the class list and stripped Tailwind's `!` to do it, and a reviewer found what that costs: Modal's sheet sets `bg-white` on the same element PersonGrid gives `bg-green-deep!`, Tailwind emits `bg-white` after `bg-green-deep`, so without the `!` white wins and the bio's cream copy sits on white at about 1.1:1. The helper saw green and passed. It now compiles `app.css` with Tailwind's own `compile()` for every class in the rendered document and runs the cascade over the rules that match an element by one class or one tag (importance, then layer, then specificity, then emitted order), with text colour inherited and grounds composited outwards to the first opaque one. Its own test proves it on known inputs first: it reproduces app.css's recorded ratios (15.18, 4.47, 1.94, 5.86, 2.10), and it resolves `bg-white bg-green-deep` to white and `bg-white bg-green-deep!` to green.

**How each keep was proved.** Every one of the 22 reviewer mutants was run against the new assertions with reddoor-maintenance's `scripts/mutate.mjs`: 22 red of 22. Two keeps are browser checks in the audit's wording (click the card's centre; `elementFromPoint` after scrolling) and are unit checks here, because the mutation harness runs vitest; `tests/smoke/pages.spec.ts` already walks the person cards for clipping in a browser.

**What the browser said about one row.** `masthead-stage-fixed` swaps the stage's `relative` for `fixed`. Built and served, with the mutant in: the stage's class reads `page-masthead-stage fixed …`, and its computed position is still `sticky` (`static` under reduced motion), because PageMasthead's own scoped rule is unlayered at (0,2,0) and outranks any utility. The mutant cannot reach a visitor. The brief's rule for a keep that cannot be written without a pin is to restore the original assertion, so `not.toContain("fixed")` is back as it was; it is a pin on an inert class and could as well go.

**Review 1: four guards missed, and opacity.** The class pins on LeadText's statement ground, CtaBanner's onDark and onCream grounds and the Footer's detail rows were removed as design pins, but each was also the only check that the text stays readable: drop `bg-dark` from the statement and its cream copy sits on the page cream at 1:1; empty onDark's `sectionClass` and the same happens; drop the onCream panel's `bg-background` and the transparent section shows the pinned navy band under `text-green-btn` at about 1.2:1; give detail rows `text-green` and the phone and address are 1.94:1. Each now has a computed keep (AA body, or 3:1 for the display-size statements), the onCream one measured against the panel alone over navy so the page cream cannot stand in for it. The reviewer's four inputs are red against them, and a design change on each (another dark ground, another readable colour) survives. The same review found the helper never read `opacity`: `opacity-30` on the toggle's linked label passed at 7.71:1 where a browser draws 1.67:1, and the six inert-label checks asserted 7.71, 15.18 and 5.86 for labels a browser draws at 2.47, 4.77 and 2.23. Text and borders are now drawn at the product of their own and every ancestor's opacity, and a ground inside a faded element throws rather than answer. The inert side is a disabled control, which WCAG exempts, so it is skipped by name instead of measured. Last, "reverses the image/copy order for imageLeft" was a contract, not a layout pin: the variation exists only to put the image first. It is back as a browser check (review 3, below), with no class or value named. The reviewer's input for it, dropping the media's `lg:order-1`, turned out to be inert: the copy keeps `order: 2`, the media falls to 0, and Chromium at 1280px still draws the image at x=8 and the copy at x=877. So it survives the check, as it should. Dropping the copy's `lg:order-2` instead puts the image at x=443, right of the copy at x=8, and that one is red.

**Reviews 2 and 3: a media-query evaluator is the wrong instrument.** The first MediaText check read each column's `order` in vitest with `declaredAnywhere`, which flattens every breakpoint, so `max-lg:order-2` and `xl:order-2` on the copy (the image on the wrong side at desktop, or between 1024 and 1279px) passed. Review 2's fix taught the helper to evaluate width queries (`computedAt`). Review 3 showed a hand-written evaluator cannot keep up with a browser: it answered "does not hold" for Tailwind's own `not-lg:` and `not-max-lg:`, for `screen and`, comma lists and reversed ranges, and it let a rule's unconditional declaration beat the same rule's later nested `@media`. `not-max-lg:-order-1` on the media, and `.mt-media { order: 0; @media (width >= 64rem) { order: -1 } }` in app.css, both put the image left under Image right and both passed. So `computedAt` and its media parser are gone, the helper is back to what the contrast guards use (133 of 133 pass, as before), and the order check moved to `tests/smoke/slice-simulator.spec.ts`: it sends one MediaText slice of each variation to `/slice-simulator` and asks Chromium whether the photo's column starts left or right of the copy's, from `getBoundingClientRect` relative to each other, no px pinned. Review 4 caught the first version of that check pinning a design value: it required two columns at a 1024px frame, `lg`'s own width, so a designer moving the split to `xl` turned both tests red with "stacked". Every spec under `tests/smoke` runs in the gate here, whatever its tag, so the `@smoke` tag was dropped as meaningless. The frame now walks 1920, 1440, 1280 and 1024px; at each the photo must be on the chosen side or the layout stacked, and only at 1920, wider than any split the 72rem band could take, must there be columns. 1440 was not used as that anchor because a split moved to `2xl` (1536) would stack there. Reading 1920 first also proves the stylesheet is loaded before a narrower read may accept "stacked". Proved by hand against the repo's Playwright config: moving the split to `xl` and to `2xl` passes; M8 (`xl:order-2`) is red at 1024 with two columns on the wrong side; review 3's two inputs, A (`not-max-lg:-order-1` on the media) and B (the nested `@media` rule in app.css), are red at 1920, as are M9 (`max-lg:order-2` in place of `lg:order-2`, from review 2) and M6b (dropping the copy's `lg:order-2`, from review 1); M6 and a gap change survive. The photo URL moved from `images.example` to `images.prismic.io`, which the CSP allows, so runs no longer post `[csp-report]`s.

**Review 5: stacked is not the same left edge.** The check read "stacked" only when the photo's column and the copy's started at the same x, so any stacked layout that narrowed one column read as a side. Reproduced: with the split moved to `xl`, `mx-auto max-w-prose xl:mx-0 xl:max-w-none` on the copy centres it under the photo at 1024, and Image right reads "photo left"; capping the photo instead (`mx-auto max-w-2xl` on `.mt-media`) fails Image left the same way. Both are ordinary tablet choices that leave the sides in columns alone, so the test was wrong. Stacked now means the two columns do not overlap vertically, and left edges are compared only when they share a row; with `items-center` two real columns always overlap, so a real side is never read as stacked. Proved by hand against the Playwright config: both inputs, the split at `xl` and at `2xl`, M6 and the gap change pass; M8 is red at 1024, A, B, M9 and M6b at 1920, and a copy `2xl:order-2` at 1440. Honest accounting: M8 passed once in ten runs, the seventh mutant of a twelve-mutant batch, with nothing in its log; nine reruns, including one replaying the gap mutant then M8 in that order, were all red at 1024 with "photo right". The cause was not found in review 5. Review 6 found it: a frame resized in place can read the new width's track sizes with the previous width's computed `order`, and its fix accepted a side only when two consecutive reads agreed (M8 red 60 of 60 under that rule). Review 7 showed that rule holds only while the stale stretch is shorter than the gap between the poll's reads, about 100ms from `expect.poll`'s default intervals: the reads just after a resize stayed stale for up to ~142ms, and two stale reads can agree. So each width now gets a fresh page, its frame created at that width, so no earlier width's styles exist to answer (M8 red 60 of 60 under this rule).

**Belief corrected on contact.** svelte-check reports 25 `./$types` errors in route files in a worktree whose `node_modules` is a symlink, on `origin/main` exactly as on this branch; it is the checkout, not the change.

## 2026-11-01 — Batch C: the animateIn delay and ScreenWidthMedia timer pins become behaviour (hand port of reddoor-starter#225, #128)

The fleet test audit (reddoorla/reddoor-workspace `audits/2026-10-26-fleet-test-audit`, batch C) found two pins here that reddoor-starter#225 had already rewritten in the starter. This is a hand port of that intent, not a cherry-pick: vida's copies are not byte-identical to the starter's pre-fix files, and vida's `animateIn.ts` carries its own `stagger` and `index` option.

`animateIn`'s "honors a custom delayMax" pinned `transitionDelay` at exactly `400ms`, for an element at `left: 500` in a 1000px viewport with `delayMax: 800`. The pin checked the arithmetic, not the contract. It now asserts three relations. `delayMax: 0` gives no delay. `delayMax: 100` keeps the delay at or under 100. With `delayMax: 800`, an element at `left: 800` gets a strictly later delay than one at `left: 200`. The third is the one that matters: the first two hold even if the delay ignored position. The delay here is `delayMax * left / innerWidth`, so all three hold on vida's code as written, and the `stagger` branch is not touched.

ScreenWidthMedia had no soft-cap test left to rewrite. An earlier pass (#127) removed it; the fleet test audit's mutant `swm-soft-cap-slow` records the soft cap as caught only by that removed test. The soft cap is the 1.2s timer armed when `setQuality` is accepted. This batch adds a soft-cap test in its place: it advances to `VIDEO_REVEAL_HARD_CAP_MS - 1` and asserts the iframe has revealed, which only the soft cap can have done, since no `bufferend` is sent. The hard-cap test now checks hidden at the cap minus one and shown at the cap. The constant is exported from a module script with a trailing comment, not a JSDoc. vida has no `scripts/capability-index.mjs` and no `docs/COMPONENTS.md`, so the starter's JSDoc problem does not arise here; the trailing form is kept so the two copies match. The other `vi.getTimerCount()` checks in that file (the fallback cleared on destroy, no timers without a `vimeoId`, all timers cleared on unmount) are teardown checks rather than cap pins, so they stay, per the brief. `src/routes/dev/guard.test.ts` does not exist in vida, so the guard part of the starter's change is skipped.

Mutation results, seven mutants named before the run, each run against the new tests and against origin/staging's test files. Against the new tests, five are red: M1 (`delayMax` ignored), M2 (delay ignores position), M4 (soft cap armed as `setInterval`), M5 (soft cap removed) and M6 (hard cap as `VIDEO_REVEAL_HARD_CAP_MS * 2`); four of those are behaviour kills, because M4 is an equivalent mutant (next paragraph). Two survive: M3 (a `delayMax` above 400 clamped to 400, a design value that changes timing only) and M7 (the soft cap not clearing the hard cap, invisible because `reveal()` is idempotent). Against origin/staging's tests, three are red (M1, M3, M6) and four survive (M2, M4, M5, M7). M2 is the case the starter's review found: the old 400ms pin happens to equal the constant-delay value at that position, so the old test cannot see the position being ignored.

M4's red on the new tests comes from the test's fake timers, which fake `setTimeout` and `clearTimeout` but not `setInterval`. The interval never fires on the test clock, so the soft-cap test fails for that reason. It is a red by the fake-timer scope, not a check that an interval is wrong in itself. Review round 1 confirmed it is an equivalent mutant: with `setInterval` and `clearInterval` faked too, M4 passes all 11 tests, and in a browser an interval reveals at 1.2s exactly as the timeout does (`reveal()` is idempotent, and `clearTimeout` clears an interval, since both share one id pool). So the new tests make four behaviour kills of seven, not five; the file's narrow `toFake` is left as it is. Round 1 also found that "honors a custom delayMax" reads the delay with `parseFloat`, which drops the unit, so a `ms` to `s` slip passed it (four exact-ms stagger tests still caught it); the test now also checks the delay ends in `ms`.

Honest accounting. The mutate harness works on committed trees and runs each mutant from a worktree, which cannot take origin/staging's test files without a commit, so the old-test column was run by a short script that applies each mutant to the working tree and restores it. That first pass ran the whole suite rather than the one file, and two mutants (M6 and M7 against the old tests) ran inside vitest until killed. Each mutant was then rerun as `vitest run <file>` on its own file, and the counts above are from those reruns: M6 old red on the hard-cap test, M7 old 10 of 10 passing. The whole-suite pass also showed two "ending a Prismic preview" tests failing under M1, which did not recur in a clean whole-suite run of the new tests or in any per-file rerun. Review round 1 explained them, and they are not this PR's: under whole-suite load the first test in `src/routes/layout-preview-end.test.ts` times out at its 60s `testTimeout` while `await import("./+layout.svelte")` runs, and its late `goto("/about")` call then lands in the second test, whose `mock.calls[0][0]` reads `/about` instead of `/`. Alone, the file passes 3 of 3, three times. So the full suite on this tree is not reliably green under load, and the count below holds for some runs, not every run. The full suite on the new tests passes: 84 files, 784 passed, 3 skipped, against 787 tests counted.

## 2026-11-01 — vida takes the starter's test tiers: `test:smoke` is `@smoke` only (batch A, #130)

vida never took the tiers reddoor-starter#180 shipped, so `test:smoke` was a bare `playwright test` and every Playwright spec, comp geometry included, blocked every merge. #127 removed the design pins from the vitest side; this is the Playwright side of the same audit (reddoorla/reddoor-workspace `audits/2026-10-26-fleet-test-audit`, batch A, option 1). It moves tests between tiers and deletes and skips nothing. Tier review round 1 corrected my first draft here: that draft left 21 tests, three of them contract families, out of the gate, which did weaken it (see Judgment calls). `test:smoke` is now `playwright install chromium && playwright test --grep @smoke`; `test:scaffold` is `--grep-invert @smoke`; `test:e2e` is everything. `test` is unchanged (`test:unit && test:smoke`), and `ci.yml` calls the shared workflow, so CI picks the tier up through `test`. CLAUDE.md gains the starter's "Tests build; they don't freeze" section, minus the nightly row.

**Counts.** 80 Playwright tests (the four rendering projects count each rendering spec per cell): 80 `@smoke` and 0 scaffold (round 4 tagged the last 4, the heart-covers-the-band spec, once per cell; `--list --grep @smoke` equals `--list`). The stage-fills-its-band half is also its own `@smoke` spec (item 4). Everything is tagged. My first draft had 55 and 21 and kept three contract families out of the gate on the strength of a rule I had reworded myself; round 1 of the tier review showed each one was a client-visible regression that went green.

**No nightly tier.** The starter's nightly list holds the reveal first-frame trace and the modal scroll lock, specs that race a clock. vida has no Playwright spec of that kind, so there is no `test:nightly` and no `nightly.yml`; a flaky timing spec, if one appears, makes the tier then.

**Judgment calls.** (1) The MediaText side specs are `@smoke`. They read `getBoundingClientRect`, but only to compare which of two columns' left edges comes first, so they read a relation and name no px; a gap or breakpoint change passes. My first draft read the starter's `boundingBox`/`near()` ban as a ban on the read and added "(nor `getBoundingClientRect`)" to this repo's copy; CLAUDE.md now says what the rule is for: no rect read that asserts a position or size, while comparing two of the page's own boxes is a contract. Without the tag, flipping `imageLeft` for `imageRight` in `MediaText/index.svelte` left vitest and the `@smoke` tier green, because `MediaText.test.ts` leaves the side to this spec. This also corrects #127's note that "every spec under tests/smoke runs in the gate": that is now true again for the contracts. (2) The no-JS runway spec (`does not leave a scroll runway`) is `@smoke` and runs in all four cells: it compares the static band with the same path's live runway. Round 2 showed its first bound of 1.2 was pinned to the comp (a band redrawn 1440 by 1000 reads 1.22 and went red with no runway present), and round 3 showed the replacement bound of 2 restated the 260vh runway: a 190vh runway with the static-frame resets deleted read 1.9 and passed, and a band drawn 1440 by 1700 read 2.07 and went red. The spec now measures the runway instead: it opens the same path in a second context with scripts and full motion, where the section IS the runway, and asserts the static band is shorter than that. Two of the page's own boxes and no number, so a pacing change or a taller comp band neither disarms nor trips it. (3) The card clipping and card-growth specs are rewritten onto `scrollHeight > clientHeight` of the card, with no rect and no px, and tagged `@smoke`. The rect form they replace summed child rects against the card's; the old comment claimed `scrollHeight` reads 0 under `overflow: hidden`, which is false (it reports the content's full height), and round 1 measured it flagging the clipped cards. Round 2 found the card-only read blind to an inner wrapper that clips (`md:max-h-[90px] md:overflow-hidden` on the text block hid the role and email while the `li`'s `scrollHeight` saw nothing), which the old rect read caught, so both specs check the card and every descendant that clips. Round 3 found that "not `visible`" also flagged `sr-only` text (a clipped 1px box by design) and a scrollable bio (every word reachable), neither of them a cut-off. They now count only `overflow-y` of `hidden` or `clip`, and skip the visually-hidden pattern (`clip-path: inset(50%)` or `clip: rect(0 0 0 0)`). `line-clamp` still counts, since it hides a person's role from sighted readers. (4) Heart-covers-the-band is `@smoke` since round 4: it resolves `mask-size` only to get the mask's box and compares it with the band's box (`>=`), two of the page's own boxes, and no comp number. Round 1 to 3 kept it scaffold on the reading that it pinned the comp's end frame; round 4 showed `heartEndPct(stageW, 0)` (the size wiring broken) shows the heart's cleft on a reduced-motion phone while all 76 `@smoke` stayed green. The stage collapsing to zero on a reduced-motion phone, the same symptom by the CSS route, is a defect that shipped once and that only a heart spec saw, so round 2 split it out: `/ static frame's stage has a height` is `@smoke` and runs in all four cells. Round 2 had it compare the stage with its band within 1px; round 3 showed that also went red when the hero gained an in-flow caption, with nothing collapsed, so it now asks only for a band and a stage taller than zero, which is the defect. Round 1 had ruled the whole spec scaffold, round 2 reversed that for this half, and round 4 for the other half too. (5) The aria snapshots in `chrome.spec.ts` are tagged. The audit's worry is that a whole-tree snapshot is an exact list; Playwright's default is `contain` for children, and I checked it: a "Press" link added to the footer column leaves both footer snapshots green. Changing or removing a name, URL or the nav bar's language group still goes red (M1 below). The footer snapshots first pinned the phone's `tel:` URL and the street address, which restate `site-config.json`; round 1 ruled that content, so both are now patterns (`/^tel:\+1\d{10}$/` and a number, a street, a state and a ZIP), and a new number and address in the config leave both green. A nav accessible-name rename (`openMenu` to "Menu") still goes red by design, and regenerating the snapshot is the same PR's step. (6) "lead paragraph pins only where it fits" is tagged: it reads computed `position`, which is neither colour nor size, and on desktop it asserts only that the band exists. Its `toBe("relative")` trade is recorded in #127 and unchanged. (7) The two axe specs in `tests/a11y` are tagged (AA contrast), as are `hides the controls that cannot open a bio` (a `display` read behind a `>0` floor), the stat-figure, one-figure and one-bio specs (`display` filters on text), the heading-painted spec (computed `opacity` of the reveal wrapper, polled), every route load, the 404, and the three simulator/CSP header specs plus the slice render. (8) The MediaText specs load four fresh simulator pages each and measured 9.6 to 17.4s alone (40 runs) and 11 to 12s under the whole gate, against the default 30s (one timeout in 170 runs, on a loaded machine), so they call `test.slow()`: a budget for the test, not an assertion window. The 25s handshake poll still fails a real hang inside it.

**Mutants** (each applied to source, run through the tier, restored with `git checkout`; Playwright against the repo's dev server on a temporary config, and, in round 1 and 2 reviews, a local `vite build` plus `preview` for the 66 specs that do not need `/dev/a11y-fixtures`, which a production build does not serve). M1 Nav lockup `href` `/` to `/nope`: `@smoke` red (8 failed, the eight nav snapshots). M2 CtaBanner closing panel `text-green-btn` to `text-green` (1.94 on cream): `@smoke` red (1 failed, the axe fixtures spec). M3 `md:h-[150px]` on the PersonGrid card is a clipping bug, not a spacing change: now `@smoke` red (3 failed, card growth and both clipping specs) and `pnpm test:unit` red too (`PersonGrid.test.ts` "never gives a clipping card a height that does not come from its content", 1 failed of 25). M3b `md:max-h-[150px]` on the same card gets past that unit test (25 of 25) and used to get past `@smoke` (55 of 55); it is now `@smoke` red (both clipping specs, 2 failed). M5 `imageLeft` flipped to `imageRight` in `MediaText/index.svelte`: `@smoke` red (both side specs, 2 failed), vitest green. M6 deleting `min-height: 0;` from the `app.html` `<noscript>` runway rule: `@smoke` red (3 failed, `/`, `/es` and `/about` in the no-js cell). M7 `aspect-ratio: auto` back to `1` in the `<noscript>` card rule: `@smoke` red (card growth, 1 failed). M8 a footer `tel:` href changed to a `mailto:`: both footer snapshots red; a new number and address in the config: green. M4 Nav bar `motion-safe:duration-300` to `duration-1000`: `@smoke` green, scaffold green (nothing measures a duration). The rewritten and newly tagged specs ran `--repeat-each=10` green (170 tests; the one timeout is item 8 above, then 20 of 20 for MediaText). Round 3 mutants, under `--grep @smoke`: `sr-only` email label and a `max-h-40 overflow-y-auto` bio, green (3 of 3 each); a card `md:max-h-[150px]` and a role `md:max-h-[10px] md:overflow-hidden`, red (3 each); HeartHero at 190vh with both `min-height: 0` resets deleted, red (5 of 12: `/` and `/es` in chromium and no-js, `/about` in no-js); a band redrawn `1440 / 1700`, green (12 of 12); an in-flow caption in the hero, green (4 of 4); M9 again, red (1). Round 2 mutants: M9 deleting the second reduced-motion phone block (`.heart-hero-stage { height: 100svh }`) in HeartHero: `@smoke` red (1, the new stage spec in the phone cell; every other `@smoke` spec was green before the split). M10 `md:max-h-[90px] md:overflow-hidden` on the PersonGrid text block: red (3, growth and both clipping specs). M3b again: red (3). Legitimate changes stay green: card padding `p-5` to `p-10` with `gap-5` (13 of 13), and the band redrawn `1440 / 1000` in `app.html`, HeartHero and PageMasthead (44 of 44). M6 again: red (3, the runway spec in the no-js cell). The new and rewritten specs ran `--repeat-each=10` green (190 tests). After round 3 the changed specs ran `--repeat-each=10` green again (190 tests), the whole `@smoke` tier passed 76 of 76 and the full suite 80 of 80.

**Round 4.** (9) The heart-covers-the-band spec is `@smoke` (review: major). Mutant `heartEndPct(stageW, 0)` in `HeartHero/index.svelte`, which round 3's gate missed (76 of 76 green, the shipped reduced-motion phone symptom): now red in the phone cell (5 of 5); the other cells cannot see it: the no-JS cells do not run the wiring, and at 1280 the measured size equals the 187.2% floor. A role `truncate` is now a clip in the two card specs: `scrollWidth > clientWidth` where `overflow-x` is `hidden` or `clip` and `text-overflow` is `ellipsis`. The ellipsis filter is needed: the first draft counted any horizontally clipping box and went red on the unmutated tree, because `object-cover` photo frames crop their image (`/about`, 2 failed). With the filter, `truncate` on the role is red (2 failed, both clipping specs) and the unmutated tree is green. The runway spec reads the live page's `innerHeight`: when the live section is no taller than one screen there is no runway, so it records an annotation and stops, instead of the review's `<=` against the live section, which is wrong on desktop (a static band of 755 against a 100vh live section of 720 reds a design that dropped the opening; the review's own numbers show it, and my first run of that fix went red 4). `min-height: 260vh` to `100vh`: 12 of 12 green by design; 190vh with both `min-height: 0` resets removed: red (5 of 12). Whole `@smoke` tier on the unmutated tree: 80 of 80.

**Round 5.** Tier review round 5 was clean: 0 majors, 3 minors and 2 nits, all folded into this PR. Minor 1: the card clip check read `text-overflow: ellipsis` as the sign of a cut-off, so a role with `overflow-hidden whitespace-nowrap` (cut mid-word, no ellipsis) passed 13 of 13. Both places in `tests/smoke/pages.spec.ts` now replace the ellipsis test in item (9) with one that counts a clipping box holding text of its own (a non-blank text node among its `childNodes`). Proof: clean tree 13 of 13 green; the role with `overflow-hidden whitespace-nowrap` red (2 failed); the role with `truncate` red (2 failed); each restored with `git checkout`. `CLAUDE.md` names both clip forms. Minor 3: `test:scaffold` exited 1 with `No tests found`, because round 4 tagged the last tests `@smoke` and the scaffold tier is empty today. It now carries `--pass-with-no-tests` and exits 0; the tier table says the tier is empty, and `--pass-with-no-tests` keeps the command green until a comp spec lands. Minor 2 and nit 2 are corrected in item (9) and in the round 4 numbers above.

**Not checked.** The nightly workflow, since none was added. `pnpm verify` end to end (the chain was not run; only the pieces named above were); lint, prettier and svelte-check were run on the changed files. With all 80 tests in the gate, the tiers save no runtime; the point is what a red means, not speed.

Usage: not readable.

## 2026-11-03 — main brought into staging, lockfile merged by pnpm (this PR)

`main` (`06762ee`) and `staging` (`78dfdfc`) conflicted in `pnpm-lock.yaml` and nowhere else, by `git merge-tree --write-tree --name-only`: Renovate's non-major group lands on `main` while lock-file maintenance and majors land on `staging`, and git merges a lockfile as text. That left the promotion #135 dirty. The branch was made with maintenance's `scripts/staging-bring-main.mjs` (reddoorla/reddoor-maintenance#1912): `main` merged into a branch cut from `staging`, `package.json` as git merged it, and the pinned pnpm 12.5.1 merging its own lockfile conflict. `pnpm install --frozen-lockfile` is clean on the result. It lands as a merge commit, never a squash, so `main` is a parent and the promotion has nothing left to merge; the promotion stays the operator's.

## 2026-11-04 — vitest 4 → 5, and Stryker needs `TEST=true` under v5 (#142, `acf61a4`)

Fleet majors phase 2, group B (the workspace's `briefs/2026-11-04-fleet-majors/`). Renovate's vitest 5 branch was still under Awaiting Schedule, so #142 is the hand-rolled equivalent: `package.json` and `pnpm-lock.yaml`. The vitest config needed no change. On both v4.1.12 and v5.1.0, 84 files ran, with 784 passed and 3 skipped. CI's log shows `RUN v5.1.0`.

The real change was `test:mutate`, which is not in CI. Stryker's vitest runner calls `createVitest` directly, so it never gets the `TEST=true` that the vitest CLI sets. Kit's server-only import guard is skipped only when `TEST === 'true'`, so under v5 it fired (`server_only_import`) on `src/hooks.server.test.ts` and the five `+server` test files. `test:mutate` is now `TEST=true stryker run` (`8be1ee8`).

The first belief was "Stryker was already broken before this bump". It was wrong, and it reached the PR body before the review caught it. It came from a full-config dry run that timed out on v4 while the machine was short of memory: an instrument failure read as a finding. A scoped run settled it. `--mutate src/lib/form-validation.ts --concurrency 2` scores 90.00% (45 killed, 5 survived) on v4, fails on v5 without the fix, and scores 90.00% (45 killed, 5 survived) on v5 with it. Review round 1 found that major; round 2 was minors only. Its one minor is #143: the one-file `npx stryker run` commands in `docs/mutation-audit.md` bypass the fix.

Before the promotion, `main` was brought into `staging` again with maintenance's `staging-bring-main.mjs` (#144, `74ac269`). `main`'s only missing commit was the previous promotion's merge commit, so the merge changed no file and only made `main` a parent. `staging--vida-legacy-foundation-rd.netlify.app` at `acf61a4` matched `vidalegacy.org` on all 8 sitemap routes (English and Spanish), `/health` and a 404, after normalising.

## 2026-11-06 — jsdom 30 → 31, and the style reads now read what a browser reads (P1-102, `claude/p1-102-jsdom-31` into `staging`)

jsdom 31.0.0 replaced its CSS engine, and inline styles now read back the way Chromium reads them. On jsdom 30 this suite failed none of its tests; on 31 it failed 7 of 787, all in `animateIn.test.ts` and `ContentWidth.test.ts`, and every one was a read of an inline style back, not a behaviour change. Chromium 153 gives jsdom 31's value for each of them. The operator chose to rewrite those reads in test files only, with no source change (workspace `decisions/2026-11-06-1745-p1-102-jsdom-31-style-serialisation.md`, answer (a); reddoorla/reddoor-maintenance#1967).

`translateY(0)` reads `translateY(0px)`. The harder one is the transition: `animateIn` writes a `var()` shorthand and then sets `transitionDelay`, and from then on the shorthand reads `""` in jsdom 31 and in a browser. The tests now read the transition the way a browser applies it, through `getComputedStyle`, with the easing token defined on `:root` the way `app.css` defines it. **Belief corrected on contact:** with the token undefined, jsdom 31 computes `transition-property: all` and `0s`, because an unresolved `var()` is invalid at computed-value time, so a computed read is only honest once the token exists. The tests use a sentinel curve for the token, so a match also proves the `var()` reached it. One read that still passed had gone vacuous on 31 (`"" === ""`): the reduced-motion check that nothing was written. It now reads `style.cssText`, and is listed in the PR.

The proof: vitest runs 84 files and 787 tests with the same per-file counts as `staging` (recounted with `--reporter=json` on both), six source mutations each turn a rewritten read red, and `environment: 'node'` turns 463 of 733 tests red.

Review round 1 (one Opus reviewer, three lenses, all six sites at once) found no blocker. Its nits are folded in: the triggered reduced-motion check now reads `style.cssText`, and ContentWidth's token is set in `beforeEach` and cleared in `afterEach`.

Review round 2 (Opus, three lenses, the six PRs at once) found minors and nits only, so the review closes clean; the nits in this PR's own files are folded in.

## 2026-11-21 — Unsplash photos are allowed by the CSP and sized like Prismic's (#154, `claude/unsplash-img-src` into `staging`)

Every Prismic image field has an Unsplash tab, and a photo picked there is served from `images.unsplash.com`, not `images.prismic.io`. This site's `img-src` did not allow that host, so the first photo an editor picked from that tab would have rendered as its alt text alone: no warning in Prismic, `naturalWidth` 0 in the browser. Beachfront shipped exactly that on 11-20 (an article hero showed only its alt text), and the fleet audit that followed (reddoor-workspace `audits/2026-11-20-unsplash-csp-fleet-gap/report.md`) found five sites with the same gap, this one among them. Nothing here was broken yet; the live vidalegacy.org homepage carried no Unsplash URL when I re-read its `img-src` at 10:08am PT.

The change is reddoorla/beachfront-dentistry#152 ported: the host in `sveltekit.config.js`'s `img-src`, a kit-config test that reads the options kit actually receives, and `imgix()`/`srcset()` widened from Prismic-only to Prismic or Unsplash, because a picked Unsplash URL carries no width and serves the full original. Unsplash is imgix-backed, so the same `w`/`auto` params apply; Beachfront's hero went from 1,545,274 B to 565,435 B. `isPrismicImageUrl` is unchanged, so an Unsplash og:image still goes out as stored.

Mutations: dropping the host turns the new kit-config test red; making the sizing Prismic-only again turns the two Unsplash image tests red. Review round 1 (Opus) found a major that the port alone would have shipped: this site's hero has a face-aware portrait crop, `portraitSrcset()`, which stayed Prismic-only. So an Unsplash hero on a phone would have got only the landscape ladder, and `object-cover` would have upscaled it about 2.6x (a 3:2 photo on a 390x844 phone at 3x picks the 1440 candidate to fill about 3800 device px), where before this PR it served the heavy but sharp original. Before widening it I checked that Unsplash honours the crop: `w=390&h=693&fit=crop&crop=faces,center` on images.unsplash.com returned exactly 390x693 (and 1170x2080 at the top of the ladder). `portraitSrcset()` now takes Unsplash too, with a test; making it Prismic-only again turns that test red. Round 2 was clean, and its one nit (the function's summary line) is folded in, as is round 1's nit (a fixture comment quoting the old img-src). The fm minor is #155. The unit suite passes 792; lint, svelte-check and build pass locally, and CI ran the rest.

One minor stays open, filed rather than fixed: a picked Unsplash URL carries `fm=jpg`, which in imgix beats `auto=format`, so these photos are sized and compressed but never served as WebP or AVIF.

## 2026-12-17 — A backslash or control character in a uid answers 404, not 500 (P1-145, #172)

`/foo%5C`, `/es/foo%5C` and `/foo%0A` answered 500 on production while a plain miss answered 404 (probed 2026-12-16, 4:03pm PT). `@prismicio/client` escapes `"` but not `\` when it builds a query, so uid `foo\` threw a ParsingError, and the loader rethrows anything that is not a miss. `loadPage` now answers 404 before it queries when the uid holds a backslash or a `\p{Cc}` control character, the guard from reddoorla/reddoor-starter#262 (squash `17bd9a9`). No Prismic uid can hold either, so nothing real is turned away.

The new test went red with the guard removed (one failure, the others passing). `pnpm verify` passed: 793 unit tests and 80 `@smoke`. The a11y step first failed for want of the Playwright build this repo pins; after `pnpm exec playwright install chromium` it and the unit tests were rerun and passed.

The PR goes into `staging`; production changes only when the operator merges the promotion PR.

## 2026-12-22 — The footer's copyright year is a `{year}` token, not a literal 2026 (#178, `claude/f05-footer-year`, into `staging`)

From the Reddoor-wide review (reddoor-workspace `audits/2026-12-22-reddoor-wide-review/F05/findings.md`, finding F05-21). `src/lib/site-config.json` said "© 2026 Vida Legacy Foundation." in both locales, so the line was going to be wrong on January 1 until someone edited the file. `Footer.svelte` does compute a year, but only for the template's "Company Name" fallback, which this site never reaches.

The JSON now says `© {year}`, and `loadSiteConfig` fills the token with the current year. Nothing a visitor sees changes today: the six prerendered pages still say "© 2026", and no `{year}` is left in their HTML (the token does ship in the JavaScript chunk that carries the config, where the loader fills it).

The review's diff re-parsed the JSON on every call. That broke an existing assertion, `expect(loadSiteConfig("en")).toBe(loadSiteConfig())`, which pins that the default locale's config is one object. The test was right, so the filled config is kept per year instead and the assertion is untouched.

Belief corrected on contact: the finding said that, because pages are prerendered, the year would change only on the first build after January 1. That is true of the served HTML and of a visitor without JavaScript. But `+layout.svelte` calls `loadSiteConfig` in the browser as well, so hydration fills in the browser's own year. Measured on the production build served locally with the browser clock set to 2027-03-01: the HTML said "© 2026" and the footer showed "© 2027" after hydration, on `/` and `/es`, with no console error or warning. So most visitors get the right year on January 1 with no deploy, and a no-JS visitor or a crawler gets the build's year until the next deploy.

Tests, in `src/lib/site-config.test.ts`: with the clock at 2027-03-01 both locales' fine print contains "© 2027" and the config holds no `{year}`; and the year follows the clock from 2026 to 2028. Both went red before the change. Mutations: with the token in the JSON and the loader not filling it, both red; with the English line set back to a literal 2026, both red. The footer's aria snapshots match `© \d+`, so they needed no regeneration, and they are the gate on the rendered page: `tests/smoke/chrome.spec.ts` ("the footer reads in the right language", `@smoke`) would fail in both locales if a literal `{year}` reached the footer. That was read, not run as a mutation. `pnpm verify` passed, 80 of 80 `@smoke`.

`{year}` is filled anywhere in the config, not only in the footer. Nothing else uses it today.

Known and left as it is: the year is the clock's, so a visitor whose device clock is wrong sees that year after hydration, and around New Year the server (UTC) and a visitor's local time can disagree for some hours. `content-check.baseline.json` still lists the two old "© 2026" literals; the checker no longer scans that file, and this change adds no warning (the one it prints is `src/lib/page-load.ts:51`, untouched here).

## 2026-12-23 — pnpm 12.5.1 → 12.30.1, past the critical advisory that failed the report's health gate (`claude/pnpm-12-30-1`, into `staging`)

Vida's December Maintenance report (due 12-30) could not be approved: its gate read "Maint: Security Updates (failing)". The cause was read, not guessed. The fleet's nightly security sweep of 2026-12-22, 10:17pm PT stored 1 critical, 0 high and 2 moderate for this site, and the one critical is pnpm itself, GHSA-jg5c-8mvg-5wph (`>=12.0.0 <12.10.0`), found by `pnpm audit` in the lockfile header. The gate fails on critical or high only.

`packageManager` now names 12.30.1, the newest 12.x, and `pnpm install` rewrote the lockfile's first YAML document, which holds pnpm's own packages. The second document, the site's dependencies, is byte-identical, so nothing a visitor sees changes. No other file pins pnpm. `pnpm audit` went from 1 critical and 2 moderate to 2 moderate; `pnpm audit --prod` from 1 critical to none.

The two moderates are minimatch, under `@stryker-mutator/core` (GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4). They are dev-only, were there before and do not gate the report, so they are left alone here.

Renovate had its own pull requests to 12.10.0 open, #179 into `main` and #180 into `staging`, both green. This goes to 12.30.1 to match Mantis and Espada. #180 is superseded by it. `main` and `staging` already conflict in `pnpm-lock.yaml` without this change (`main` has #170, `staging` has the lockfile refresh #176), so `main` has to be merged into `staging` before the promotion. If #179 reaches `main` first, that merge also conflicts on the pin and the lockfile header: keep 12.30.1. The sweep reads `main`, so the gate can only clear once a fixed pnpm is there.

## 2026-12-23 — `main` into `staging` by hand, keeping `staging`'s lockfile (`claude/main-into-staging-20261223-pnpm`)

The promotion could not merge: `main` (`1bba39f`, #170) and `staging` (`e95d7c3`) conflict in `pnpm-lock.yaml` and nowhere else. Maintenance's `scripts/staging-bring-main.mjs` stopped with exit 2, because pnpm's own merge put `@babel/generator`, `@babel/parser` and `@babel/traverse` back from `main`'s 8.1.7 to 8.0.10, and `tslib` from 2.9.1 to 2.8.1.

`staging`'s lockfile already answers the merged tree: #170 changed no range in `package.json`, only the lockfile, `.nvmrc` and one Action digest. So the merge takes `staging`'s lockfile unchanged, and those four older versions are a choice. They are second-hand dependencies of `@babel/core` 8.0.10 and `rxjs` 7.8.2, both reached only through Stryker, the dev-only mutation tester that neither CI nor the build runs. Each is inside its dependent's range, and `pnpm audit` reports nothing on them. The other way round is worse: seeding from `main`'s lockfile put back 24 of `staging`'s versions, svelte (5.63.0 to 5.62.0) and rolldown among them.

The runbook's hand fix, `pnpm update --no-save --lockfile-only` on the four names, changed nothing here on pnpm 12.30.1, with or without `--depth Infinity`: the older copies are still in range for their dependents, so pnpm keeps them. What the merge really brings into `staging` is `.nvmrc` 24.24.0 and `create-github-app-token` v3.5.0 in `renovate.yml`.

## 2026-12-26 — The gate stops reading the client's published pages, and runs on the built site (nine issues, `claude/issue-cleanup-vida`, into `staging`)

Nine open issues, seven of them about tests that went red, or stayed green, for the wrong reason. Nothing a visitor sees changes.

**#93: an edit in Prismic could turn the next unrelated PR red.** The required suite found slices on `/` and `/about` by type and position, so the client removing the stats band would have failed eight runs of somebody else's PR. The gate now reads `/dev/pages/home` and `/dev/pages/about`: the published slice lists, filled from the slices' committed `mocks.json` and rendered straight into `main`, because the rules under test are `main > section` rules and `/dev/a11y-fixtures` wraps each slice in a box. The same checks still run on the live pages, tagged `@nightly`, in a new `nightly.yml` that blocks nothing. `mocks.json` is the Type Builder's format, not the API's, so `mock-slices.ts` reads one into the other, and throws on a field type it does not know rather than rendering an empty one.

**#6: the suite ran on `vite dev`.** It now builds and serves the build (`reddoor.gateServer: "preview"`). The installed `@reddoorla/maintenance` does not pass the flag that keeps `/dev/*` in a build, so `playwright.config.ts` does; a later version passes it itself. A new test answers for both Adobe hosts, asks each for a stylesheet and a face, and expects no refusal; then it adds a stylesheet from a host nobody allowed and expects the refusal, which shows the policy is in force. Nightly, the same page loads Adobe's real kit and waits for a real Pragmatica face.

**#91 and #92: pins on design values.** Most of both had been done by the fleet test audit in October. What was left: the opening's height and the desktop slide-over are in the scaffold tier now, and the phone half of the lead paragraph stays in the gate because Nicole asked for it. The heading's opacity must be above 0, not exactly 1. The footer's hit area was three class strings; it is now a browser test that asks what is under a point 11.5px above and below each link's middle, which is WCAG's 24px and not the design's. `heroVideo.ts` exports the portrait crop's `media`, and the test reads it off the rendered `<source>`, not out of the `.svelte` file.

**#173** is the one change in behaviour: `/api/preview` with an unknown or malformed `documentId`, or a token Prismic refuses outright, answered 500 on production and answers 400 now. (A made-up token beside a real document id was never an error: the client falls back to the published ref and redirects.) An outage, a refused access token and a wrong repository name still surface as 5xx. **#155:** Prismic's Unsplash picker stores `fm=jpg`, which beats `auto=format` in imgix, so it is dropped for that host. **#110, #129:** the end-of-preview navigation's way past the preview prefix is tested, and that file imports the layout once, before its first test, so a slow import cannot fail two tests. **#143:** two commands in `mutation-audit.md`.

Mutations: twelve in the unit suite and nine in the browser suite, each red in the test meant to catch it. Among them: the stats band taken out of the fixture, `p.typekit.net` out of `style-src` and out of `font-src`, `--color-green-mid-aa` set to `#527e01`, the footer's pseudo-element flattened, and the person card's old square height, which the committed mocks catch too.

The whole browser suite, all three tiers, takes 56 seconds here including the build.

Review round 1 found the fixture pages leaking: on the deploy preview `/dev/pages/home` was a 404 and `/dev/pages/home/__data.json` a 200 with every slice, because Kit runs a layout's load and its page's side by side and the guard is the layout's. The page's load awaits `parent()` first now. The older `/dev` pages have no server load, so they had nothing to leak. The about fixture also gained a board-style card row, which only the live page had covered.

## 2027-01-01 — The fleet's current tools and gate (`chore/tools-0127-and-gate`, into `staging`)

Tools and CI files only, because the site is parked. `@reddoorla/maintenance` goes from 0.97.0 to 0.127.0. The old and new builds serve the same HTML and headers on the home, about, donate and contact pages (Spanish home, about and contact too), `/health` and a missing page, ignoring build hashes. From 0.127.0 the package counts a stored form message in Google Analytics, but only through its own analytics loader. This site has its own (`src/lib/analytics.ts`), so nothing new is sent and the privacy page stays as it is. A move to the package's loader would need the privacy sentence with it.

`main-gate.yml` is the current shared template, which no longer retries a failure that waiting cannot fix, such as a missing sign-in (reddoorla/reddoor-maintenance#1897). The other shared configs already matched (reddoorla/reddoor-maintenance#1007). TypeScript 7 and `@types/node` 26 stay behind by earlier fleet decisions.

The review found one thing those page loads could not show. Since 0.97.0 the package answers a rate-limited form (429) with its own sentence, in English, so the Spanish form would have failed in English. The action now passes the panel's own error for that case too, in each language, which is what a visitor saw before. `contact-action.test.ts` posts to both forms with the ingest answering 429 and is red without the line.
