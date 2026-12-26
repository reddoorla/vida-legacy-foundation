import { test, expect, type Page } from "@playwright/test";

import { HEART_ART_RATIO } from "../../src/lib/slices/HeartHero/heart";

/**
 * Invariants that must hold in EVERY rendering state, run once per project.
 *
 * See playwright.config.ts for the matrix. Nothing here sets `test.use` — the
 * project decides scripts, motion and viewport, and that is the whole point:
 * each of these was originally asserted in exactly one cell, because that is
 * where its defect happened to be found.
 *
 * Everything is polled rather than read once. With scripts on, the values these
 * assertions read are written by effects after hydration, and `load` fires well
 * before that on the dev server the suite runs against; without scripts they
 * are correct from the first paint. A single read is a race in one cell and
 * fine in the other three, which is the worst of both.
 *
 * The gate reads /dev/pages/*, the published pages' slice lists filled from the
 * committed mocks, so an edit the client publishes cannot turn a PR red (#93).
 * The same checks run against the live pages in nightly.yml, which blocks
 * nothing.
 */
const HOME = "/dev/pages/home";
const ABOUT = "/dev/pages/about";
const HOMES = [
  { home: HOME, tag: "@smoke" },
  { home: "/", tag: "@nightly" },
];

const state = () => {
  const { javaScriptEnabled, viewport } = test.info().project.use;
  return {
    scripts: javaScriptEnabled !== false,
    width: viewport?.width ?? 1280,
  };
};

/** The `.reveal` wrapper's painted opacity for a page's only `<h1>`. */
async function headingOpacity(page: Page) {
  return page
    .locator("#main-content h1")
    .first()
    .evaluate((el) => {
      // Opacity is on the ancestor and does NOT inherit as a computed value, so
      // the h1's own reads 1 while it is completely invisible — and
      // `toBeVisible()` passes at opacity 0 too, since both look at the box
      // rather than the paint. `?? el` here would be a silent pass; a missing
      // wrapper must fail loudly instead.
      const box = el.closest(".reveal");
      return box ? getComputedStyle(box).opacity : null;
    });
}

for (const { path, name, tag } of [
  { path: HOME, name: "HeartHero", tag: "@smoke" },
  { path: ABOUT, name: "PageMasthead", tag: "@smoke" },
  { path: "/", name: "HeartHero", tag: "@nightly" },
  { path: "/es", name: "HeartHero (es)", tag: "@nightly" },
  { path: "/about", name: "PageMasthead", tag: "@nightly" },
]) {
  test(`${path} paints its only heading (${name})`, { tag }, async ({ page }) => {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const h1 = page.locator("#main-content h1").first();
    await expect(h1, `no <h1> rendered on ${path}`).toBeAttached();

    await expect
      .poll(() => headingOpacity(page), {
        message: `no .reveal wrapper around the <h1> on ${path} — check the selector`,
      })
      .not.toBeNull();
    // Painted at all, not how strongly: that is the designer's.
    await expect
      .poll(async () => Number(await headingOpacity(page)), {
        message: `the only <h1> on ${path} is invisible in this rendering state`,
      })
      .toBeGreaterThan(0);
  });
}

// Untagged, so in the scaffold tier: how tall the opening band is belongs to
// the design (#91). The defect a visitor could see, copy left invisible above a
// runway nobody can play, is held by the heading test above.
for (const { path, name } of [
  { path: HOME, name: "HeartHero" },
  { path: ABOUT, name: "PageMasthead" },
]) {
  test(`${path} does not leave a scroll runway (${name})`, async ({ page, browser }) => {
    // The static band against the live runway, both measured: the same path
    // is opened in a context with scripts and full motion, where the band IS
    // the scroll runway, and the state under test must be shorter than it.
    // Two of the page's own boxes and no number, so a pacing change to the
    // runway (260vh to 190vh) or a taller comp band neither disarms nor trips
    // it, and a design that drops the opening passes. Left at frame 0, the runway is screens of one unchanging frame with
    // the page's copy at opacity 0 above it.
    const { viewport, baseURL } = test.info().project.use;
    const live = await browser.newContext({
      baseURL,
      viewport: viewport ?? undefined,
      javaScriptEnabled: true,
      reducedMotion: "no-preference",
    });
    let runway: number;
    let liveScreens: number;
    try {
      const lp = await live.newPage();
      await lp.goto(path, { waitUntil: "domcontentloaded" });
      runway = await lp
        .locator("#main-content > section")
        .first()
        .evaluate((el) => el.getBoundingClientRect().height);
      liveScreens = await lp.evaluate(() => window.innerHeight);
    } finally {
      await live.close();
    }
    expect(runway, `${path} has no live runway to compare with`).toBeGreaterThan(0);
    await page.goto(path, { waitUntil: "domcontentloaded" });
    // A design that drops the scroll opening leaves a live section no taller
    // than one screen: there is no runway, so nothing for the static frame
    // to be shorter than (the static band can be taller than a screen
    // without a runway existing, so a `<=` against the live section would
    // trip on the very design this lets through). Say so and stop.
    if (runway <= liveScreens) {
      test.info().annotations.push({
        type: "no runway",
        description: `${path} has no scroll runway in the live page, so there is none to leave`,
      });
      return;
    }
    await expect
      .poll(
        () =>
          page
            .locator("#main-content > section")
            .first()
            .evaluate((el) => el.getBoundingClientRect().height),
        { message: `${path} still renders a scroll runway` },
      )
      .toBeLessThan(runway);
  });
}

for (const { home, tag } of HOMES) {
  test(`${home} static frame's stage has a height`, { tag }, async ({ page }) => {
    // Reduced motion and no scripts both show the hero's static end frame, and
    // every cell of this file is one of those. The stage is `height: 100%` of a
    // band that has only a min-height, which computes to `auto` unless the
    // band's own height is set; every child is absolutely positioned, so the
    // stage collapses to zero and a phone shows the heart's cleft and point
    // with green around the photograph. It shipped once, for one build. This
    // asks only that the stage is not zero, so any band size, and any in-flow element added to it, passes.
    await page.goto(home, { waitUntil: "load" });
    await expect
      .poll(
        () =>
          page.locator(".heart-hero").evaluate((section) => {
            const stage = section.querySelector(".heart-hero-stage");
            if (!stage) return null;
            const band = section.getBoundingClientRect().height;
            return band > 0 && stage.getBoundingClientRect().height > 0;
          }),
        { message: "the hero's stage has no height (collapsed to zero?)" },
      )
      .toBe(true);
  });

  test(`${home} opens the heart far enough to cover the band`, { tag }, async ({ page }) => {
    await page.goto(home, { waitUntil: "load" });

    // Measured from the resolved `mask-size`, which the two halves of the site
    // express differently and deliberately:
    //
    //   with scripts     `<pct>% auto`      — a percentage of the stage's WIDTH,
    //                                         which only a ResizeObserver knows
    //   without scripts  `auto 273.4919%`   — the same heart as a multiple of the
    //                                         positioning area's HEIGHT
    //
    // CLAUDE.md argues those are algebraically identical at every aspect. This is
    // the only thing that measures it in a browser, and it could not before:
    // parsing the first token as a width is a NaN on the no-JS form.
    await expect
      .poll(
        () =>
          page.locator(".heart-hero").evaluate((section, ratio) => {
            const mask = section.querySelector(".heart-mask") as HTMLElement | null;
            const stage = section.querySelector(".heart-hero-stage") as HTMLElement | null;
            if (!mask || !stage) return null;
            const band = section.getBoundingClientRect();
            const box = mask.getBoundingClientRect();

            const [first, second = "auto"] = getComputedStyle(mask).maskSize.split(/\s+/);
            const resolve = (token: string, basis: number) =>
              token === "auto"
                ? null
                : token.endsWith("%")
                  ? (parseFloat(token) / 100) * basis
                  : parseFloat(token);
            let w = resolve(first, box.width);
            let h = resolve(second, box.height);
            if (w === null && h !== null) w = h * ratio;
            if (h === null && w !== null) h = w / ratio;
            if (w === null || h === null) return null;

            return {
              // The root cause of the reduced-motion phone bug, asserted
              // directly: `height: 100%` against a band that only has a
              // min-height computes to `auto`, every child is absolutely
              // positioned, and the box collapses to zero — so there is
              // nothing for heartEndPct to measure and it falls back to the
              // comp's 187.2%, which on a phone leaves the heart's cleft and
              // point on screen with green around them.
              stageCollapsed: stage.getBoundingClientRect().height === 0,
              coversWidth: w >= band.width,
              coversHeight: h >= band.height,
            };
          }, HEART_ART_RATIO),
        { message: "the open heart never covered the band" },
      )
      .toMatchObject({ stageCollapsed: false, coversWidth: true, coversHeight: true });
  });

  test(
    `${home} shows the real stat figures, not the count's starting zeros`,
    { tag },
    async ({ page }) => {
      // CountUp's visible layer is a tween that starts at `startValue` and is run
      // by onMount, so with no script the band read "0+", "0 people", "0%",
      // "0 lives" — not unanimated but WRONG, while the sr-only sibling carried
      // the truth all along, which is why nothing in the suite could see it.
      await page.goto(home, { waitUntil: "load" });
      const figures = () =>
        page.locator('[data-slice-type="stats_band"] [aria-hidden="true"]').evaluateAll((els) =>
          els
            .filter((el) => getComputedStyle(el).display !== "none")
            .map((el) => (el.textContent ?? "").trim())
            .filter(Boolean),
        );

      await expect
        .poll(figures, { message: "no stat figures found — check the selector" })
        .not.toHaveLength(0);
      // Polled because with scripts the tween genuinely passes through zero on its
      // way to the real number; the assertion is about where it comes to rest.
      await expect
        .poll(async () => (await figures()).filter((f) => /^0\b/.test(f)), {
          message: "stats still reading zero",
        })
        .toEqual([]);
    },
  );

  test(`${home} paints one figure per stat, not both candidates`, { tag }, async ({ page }) => {
    // The other half of the coupling. CountUp renders `.countup-live` and
    // `.countup-nojs`, both aria-hidden, and app.css plus the <noscript><style>
    // in app.html decide which one paints. A class name that drifts out of step
    // with either shows every visitor "100,000+ 100,000+" without tripping axe,
    // a type error or a console warning.
    //
    // Counted by what is PAINTED, not by class name: naming `.countup-nojs` in
    // the selector passed the mutation happily, because a renamed class simply
    // stopped matching, so the test measured one element and found one.
    await page.goto(home, { waitUntil: "load" });
    const roots = page.locator('[data-slice-type="stats_band"] .countup-live');
    expect(
      await roots.count(),
      "no CountUp in the stats band — check the selector",
    ).toBeGreaterThan(0);

    await expect
      .poll(
        () =>
          roots.evaluateAll((els) =>
            els.map(
              (live) =>
                [...(live.parentElement?.children ?? [])].filter(
                  (c) =>
                    c.getAttribute("aria-hidden") === "true" &&
                    getComputedStyle(c).display !== "none",
                ).length,
            ),
          ),
        { message: "a stat is painting more than one figure" },
      )
      .toEqual(await roots.evaluateAll((els) => els.map(() => 1)));
  });
}

test(
  "a card shows exactly one bio, whichever half of the coupling is live",
  { tag: "@smoke" },
  async ({ page }) => {
    // /about carries no bios today, and a card only opens when it has one, so
    // the fixtures page is the only rendered bio on the site.
    //
    // The two halves are opposites — with scripts the bio belongs to the pop-up
    // alone and `.person-bio-nojs` is display:none, which also keeps it out of
    // the accessibility tree; without scripts the pop-up cannot open and the
    // inline bio is the only copy there is. So the invariant is not "shown" or
    // "hidden", it is that exactly one of the two is reachable, and it is stated
    // that way here so it can run in every cell rather than twice with opposite
    // expectations.
    const { scripts } = state();
    await page.goto("/dev/a11y-fixtures", { waitUntil: "load" });
    const bios = page.locator(".person-bio-nojs");
    expect(await bios.count(), "the fixtures page no longer renders a bio").toBeGreaterThan(0);

    await expect
      .poll(
        () =>
          bios.evaluateAll(
            (els) => els.filter((el) => getComputedStyle(el).display !== "none").length,
          ),
        {
          message: scripts
            ? "a card bio is visible even though the pop-up can open it"
            : "no bio revealed on a card that has no other way to show one",
        },
      )
      .toBe(scripts ? 0 : await bios.count());
  },
);

/** The band that holds the mission paragraph, the first after the hero. */
const leadBand = (page: Page) =>
  page
    .locator('main > section[data-slice-type="lead_text"][data-slice-variation="onDark"]')
    .first();
const position = (band: ReturnType<typeof leadBand>) =>
  band.evaluate((el) => getComputedStyle(el).position);

for (const { home, tag } of HOMES) {
  test(`${home} never pins the lead paragraph on a phone`, { tag }, async ({ page }) => {
    // A pinned band gets covered by the next one, which is the comp's effect,
    // but it only works where the band's own copy fits above the band covering
    // it. The mission paragraph is taller than a 390x664 phone, so the columns
    // band slid up over a paragraph still mid-sentence and cut it at "and
    // embraced while connecting" (Nicole, on Discord 2026-09-09).
    //
    // The class assertion for this lives in the slice's unit test; what can only
    // be checked here is that the CSS behind the class actually wins: it sits
    // at the same specificity as the rule it overrides, so it is source order
    // that decides, and nothing but a real cascade proves that.
    test.skip(state().width >= 768, "a wide screen may pin it; see the scaffold test below");
    await page.goto(home, { waitUntil: "domcontentloaded" });
    await expect(leadBand(page), `${home} has no lead paragraph band`).toHaveCount(1);
    // The poll waits for the in-flow value the stylesheet gives, not merely "not
    // sticky", which `static` (before the CSS applies) would also satisfy.
    // "relative" is what `main > section` gives every in-flow band for paint
    // order; a change that makes in-flow sections `static` keeps the phone
    // contract but turns this red, and that trade is chosen, not missed.
    await expect
      .poll(() => position(leadBand(page)), {
        message: "the lead paragraph is pinned on a screen too short to hold it",
      })
      .toBe("relative");
  });
}

// Untagged: the comp's slide-over effect, which a human may change (#91).
test(`${HOME} pins the lead paragraph on a wide screen`, async ({ page }) => {
  test.skip(state().width < 768, "never on a phone; see the test above");
  await page.goto(HOME, { waitUntil: "domcontentloaded" });
  await expect.poll(() => position(leadBand(page))).toBe("sticky");
});
