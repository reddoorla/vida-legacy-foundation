<script lang="ts">
  import HeroBackgroundImage from "$lib/components/HeroBackgroundImage.svelte";
  import { PORTRAIT_HERO_ASPECT } from "$lib/utils/image";
  import { PrismicLink, PrismicRichText } from "@prismicio/svelte";
  import { isFilled } from "@prismicio/client";
  import type { Content } from "@prismicio/client";
  import { TEXTURE_LQIP } from "./texture-lqip";
  import { heartEndPct } from "./heart";
  import { coverBox, HERO_PORTRAIT_MEDIA, shouldPlayHeroVideo, watchWide } from "./heroVideo";
  import VimeoBackground from "$lib/components/VimeoBackground.svelte";
  import { runAutoOpen } from "$lib/utils/autoOpen";

  let { slice }: { slice: Content.HeartHeroSlice } = $props();

  let hasImage = $derived(isFilled.image(slice.primary.image));
  let hasHeading = $derived(isFilled.richText(slice.primary.heading));
  let ctas = $derived((slice.items ?? []).filter((i) => i.cta_label && isFilled.link(i.cta_link)));

  const TEXTURE_FULL = "/texture-grain.webp";

  // Walk the grain up in quality after first paint. The inlined LQIP ships in
  // the HTML so the ground is never flat green; the full file fades over it.
  //
  // Deliberately an Image() in an $effect and NOT `<img onload=...>`: this
  // site's CSP grants script-src nonces WITHOUT 'unsafe-inline', so an inline
  // handler is silently blocked and the texture would stay at LQIP forever with
  // no console error. See "Two CSP traps" in CLAUDE.md.
  let textureReady = $state(false);

  $effect(() => {
    const img = new Image();
    let cancelled = false;
    const done = () => {
      if (!cancelled) textureReady = true;
    };
    img.addEventListener("load", done);
    img.addEventListener("error", done);
    img.src = TEXTURE_FULL;
    if (img.complete) done();
    return () => {
      cancelled = true;
      img.removeEventListener("load", done);
      img.removeEventListener("error", done);
    };
  });

  // The four Figma variants of Masthead #2 (5155:1491) ARE the animation spec:
  //   Property 1=1        heart at rest on the green ground
  //   Property 1=2        heart fully open, photo full-bleed
  //   Property 1=Variant3 eyebrow + heading revealed
  //   Property 1=Variant4 CTAs + scroll bar revealed
  //
  // Nothing is keyframed in Figma's motion system (get_motion_context returns
  // an empty set even recursively), so the frames carry the states and the
  // timing between them is ours — modelled on reddoor-website's
  // OpeningAnimation, which stages its reveal the same way through its
  // showCompelling / showButtons thresholds.
  //
  // The heart's two sizes ARE specified: the mask is 669.436px wide at rest and
  // 2696.08px in Variant4, against a 1440px band — 46.49% opening to 187.2%.
  // So is where it sits: at rest its top is at 173 of 860 (the mask's 584px
  // leaves 276 to place, and 173 of that is 62.7%); open, it is centred.
  const HEART_START_PCT = 46.49;
  const HEART_START_Y = 62.7;
  const HEART_END_Y = 50;
  const HEART_OPEN_THROUGH = 0.55; // heart fully open this far through the runway
  const COPY_AT = 0.6;
  const CTAS_AT = 0.74;

  let sectionEl: HTMLElement | undefined = $state();
  let stageEl: HTMLElement | undefined = $state();
  let stageW = $state(0);
  let stageH = $state(0);
  let progress = $state(0);
  let reducedMotion = $state(false);
  let frame = 0;

  const update = () => {
    const el = sectionEl;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scrollable = rect.height - window.innerHeight;
    // Unmeasurable runway (rect still 0 pre-layout, or a viewport taller than
    // the section) falls back to 0 — the closed, resting heart — so the hero
    // never flashes open before the first scroll corrects it.
    progress = scrollable <= 0 ? 0 : Math.min(Math.max(-rect.top / scrollable, 0), 1);
  };

  const onScroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  };

  $effect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion = mq.matches;
    const onMQ = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (!e.matches) update();
    };
    mq.addEventListener("change", onMQ);

    if (!mq.matches) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      update();
    }

    return () => {
      mq.removeEventListener("change", onMQ);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  });

  // The hero opens itself for a visitor who has just arrived: after a beat the
  // runway is scrolled for them, through the CTA frame (past CTAS_AT) so the
  // heart, the copy and the buttons are all in. The mechanism — when it
  // declines, what cancels it, the easing — is shared with the masthead that
  // opens /about and /donate; see $lib/utils/autoOpen.
  const AUTO_OPEN_THROUGH = 0.8;

  $effect(() => {
    if (!sectionEl) return;
    return runAutoOpen({
      section: sectionEl,
      reducedMotion,
      key: "vlf:hero-opened",
      through: AUTO_OPEN_THROUGH,
    });
  });

  // Reduced motion lands on the FINAL frame, not the first. The hero carries
  // the page's heading and its primary calls to action; leaving a
  // reduced-motion visitor on frame 1 would be a green field with no message
  // and nothing to act on. This is the opposite of what the image-only version
  // of this slice did — correct then, wrong the moment the hero gained copy.
  // The open size: the comp's, or whatever this stage's shape needs — see
  // ./heart.ts. Measured rather than chosen by a media query, because it
  // follows the stage's aspect, and measured in BOTH modes since reduced
  // motion lands on the open frame.
  let endPct = $derived(heartEndPct(stageW, stageH));

  $effect(() => {
    const el = stageEl;
    if (!el) return;
    const measureStage = () => {
      stageW = el.offsetWidth;
      stageH = el.offsetHeight;
    };
    measureStage();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measureStage);
      return () => window.removeEventListener("resize", measureStage);
    }
    const ro = new ResizeObserver(measureStage);
    ro.observe(el);
    return () => ro.disconnect();
  });

  let heartSize = $derived(
    reducedMotion
      ? endPct
      : HEART_START_PCT + Math.min(progress / HEART_OPEN_THROUGH, 1) * (endPct - HEART_START_PCT),
  );
  let heartY = $derived(
    reducedMotion
      ? HEART_END_Y
      : HEART_START_Y + Math.min(progress / HEART_OPEN_THROUGH, 1) * (HEART_END_Y - HEART_START_Y),
  );
  // The clip layered over the still. `wide` starts false and is only ever set
  // by an effect, so the SERVER renders no player at all — which is what makes
  // the scriptless, reduced-motion and phone cases cost nothing rather than
  // cost a hidden element. See ./heroVideo.ts for why each one declines, and
  // VimeoBackground for why the embed also waits for a real interaction.
  let vimeoId = $derived(slice.primary.vimeo_id?.trim() ?? "");
  let wide = $state(false);

  $effect(() => watchWide((w) => (wide = w)));

  let playVideo = $derived(shouldPlayHeroVideo({ hasVideo: !!vimeoId, reducedMotion, wide }));

  // The player is SIZED to cover, not fitted: an iframe ignores object-fit.
  // Same stage measurements the heart is sized from, so the two can never
  // disagree about how big the stage is.
  let videoBox = $derived(coverBox(stageW, stageH));

  let copyIn = $derived(reducedMotion || progress >= COPY_AT);
  // The bar arrives with the calls to action: Variant3 holds it just below
  // the frame (y=860 of 860) and Variant4 has it in place — at rest the hero
  // is the full viewport of green and heart, nothing else.
  let ctasIn = $derived(reducedMotion || progress >= CTAS_AT);
</script>

<svelte:head>
  {#if hasImage}
    <link
      rel="preload"
      as="image"
      href="/heart-mask.png"
      crossorigin="anonymous"
      fetchpriority="high"
    />
  {/if}
</svelte:head>

<!--
  Homepage masthead. Geometry is the comp's (Figma 5155:1491, 1440x860):
    heart  669.436px wide at rest -> 46.49% of the band, opening to 187.2%
    copy   left 79.67px (5.53%), bottom 224px (26.05%), width 630.333px
    bar    100px tall (11.63%), #263b02, arrow 66.333px

  The heart and the arrow are the comp's own exported assets
  (static/heart-mask.png, static/arrow-down.svg), NOT hand-drawn — see "never
  redraw an asset" in CLAUDE.md.
-->
<section
  bind:this={sectionEl}
  data-slice-type={slice.slice_type}
  data-slice-variation={slice.variation}
  class="heart-hero bg-green relative isolate w-full"
>
  <div bind:this={stageEl} class="heart-hero-stage relative w-full overflow-hidden">
    <!-- Decorative grain. Blend + opacity live on the wrapper so they apply
         ONCE to the composited result — putting them on both layers would
         double-lighten during the cross-fade. -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 opacity-20 mix-blend-plus-lighter"
    >
      <div
        class="absolute inset-0 bg-cover bg-center"
        style="background-image: url('{TEXTURE_LQIP}')"
      ></div>
      <div
        class="texture-full absolute inset-0 bg-cover bg-center"
        class:is-ready={textureReady}
        style="background-image: url('{TEXTURE_FULL}')"
      ></div>
    </div>

    <!-- Legibility scrim. NOT in the comp, which sets #fffbf4 copy straight onto
         the photograph — contrast there depends entirely on whichever image an
         editor uploads, and axe cannot measure text over an image. This keeps
         the designed colours while making them safe against any photo.

         It lives INSIDE the masked element, so the heart clips it and the
         gradient darkens only the photograph. A mask applies to everything an
         element paints, children included, which is why this needs no mask
         rules of its own and nothing in app.html's noscript block: wherever the
         photo is, the scrim is, at exactly the same size and position, in every
         frame of the opening and in the scriptless one. Nicole, on Discord
         (2026-09-07): "could the dark overlay on the homepage masthead only
         apply to the image, not the green cutout?" — as a sibling it covered
         the whole stage, so at rest it dulled the green ground the heart sits
         on, which is a flat brand fill the comp never darkens.

         The copy is safe either way: it is revealed at COPY_AT (0.6), past the
         point the heart is fully open (0.55), and heartEndPct guarantees an
         open heart covers the stage — so the scrim is under the copy in every
         frame the copy exists in. -->
    {#if hasImage}
      <div
        class="heart-mask absolute inset-0"
        style="--heart-size: {heartSize}%; --heart-y: {heartY}%"
      >
        <!-- portrait: a phone gets a face-aware, phone-shaped crop instead of
             the landscape master magnified by object-cover. -->
        <HeroBackgroundImage
          image={slice.primary.image}
          portrait={PORTRAIT_HERO_ASPECT}
          portraitMedia={HERO_PORTRAIT_MEDIA}
          class="h-full w-full object-cover"
        />
        <!-- The same licensed asset in motion, over its own first frame. The
             image above IS the poster — they are the same clip — so there is no
             second asset to keep in step, and every state where the player is
             absent, waiting or stalled shows the photograph the comp specified
             rather than a gap. It carries no meaning the alt does not already
             carry, so it is decorative throughout. -->
        {#if playVideo}
          <VimeoBackground {vimeoId} width={videoBox.width} height={videoBox.height} />
        {/if}
        <div aria-hidden="true" class="hero-scrim pointer-events-none absolute inset-0"></div>
      </div>
    {:else}
      <!-- No photo, so there is no heart to clip to and nothing to protect the
           copy: cream on bare --color-green is 1.94, and this site ships no
           white-on-green anywhere. The scrim stays full-bleed and carries the
           bottom of the band to ~4.5. -->
      <div aria-hidden="true" class="hero-scrim pointer-events-none absolute inset-0"></div>
    {/if}

    <div class="hero-copy reveal absolute" class:is-in={copyIn}>
      {#if slice.primary.eyebrow}
        <p class="t-label-lg text-light">
          {slice.primary.eyebrow}
        </p>
      {/if}
      {#if hasHeading}
        <div class="hero-heading text-cream font-heading">
          <PrismicRichText field={slice.primary.heading} />
        </div>
      {/if}
      {#if ctas.length}
        <div class="reveal flex flex-wrap gap-5" class:is-in={ctasIn}>
          {#each ctas as cta, i (i)}
            <PrismicLink field={cta.cta_link} class="vlf-pill vlf-pill--dark">
              {cta.cta_label}
            </PrismicLink>
          {/each}
        </div>
      {/if}
    </div>

    <div
      class="hero-bar bg-green-btn absolute inset-x-0 bottom-0 flex items-center justify-center"
      class:is-in={ctasIn}
    >
      <img src="/arrow-down.svg" alt="" aria-hidden="true" class="hero-arrow" />
    </div>
  </div>
</section>

<style>
  /* The scroll runway. Under reduced motion it collapses to the comp's band,
     set in CSS rather than JS so the first paint is already correct. */
  .heart-hero {
    min-height: 260vh;
  }

  .heart-hero-stage {
    position: sticky;
    top: 0;
    height: 100vh;
  }

  .heart-mask {
    -webkit-mask-image: url("/heart-mask.png");
    mask-image: url("/heart-mask.png");
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center var(--heart-y, 50%);
    mask-position: center var(--heart-y, 50%);
    /* Width drives it; height follows the mask's own 669.436/584 aspect. */
    -webkit-mask-size: var(--heart-size) auto;
    mask-size: var(--heart-size) auto;
  }

  .hero-scrim {
    background: linear-gradient(
      to top,
      rgb(0 0 0 / 0.55) 0%,
      rgb(0 0 0 / 0.28) 34%,
      rgb(0 0 0 / 0) 62%
    );
  }

  .hero-copy {
    left: 5.53%;
    right: 5.53%;
    bottom: 26.05%;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: clamp(1.25rem, 2.8vw, 2.5rem);
  }

  @media (min-width: 768px) {
    .hero-copy {
      right: auto;
      max-width: 43.8%;
    }
  }

  /* The comp's headline: 40/50, Light — its box trimmed to the caps like
     every Extended style in the comp, so the 40px gaps either side of it
     measure cap-to-baseline. */
  .hero-heading :global(h1),
  .hero-heading :global(h2) {
    font-size: clamp(1.5rem, 2.78vw, 2.5rem);
    line-height: 1.25;
    font-weight: 300;
    text-box: trim-both cap alphabetic;
  }

  /* Off the bottom edge until the calls to action are in, then it rises with
     them (the same 700ms as the copy). */
  .hero-bar {
    height: 11.63%;
    min-height: 3.5rem;
    transform: translateY(100%);
    transition: transform 700ms ease-out;
  }

  .hero-bar.is-in {
    transform: none;
  }

  .hero-arrow {
    width: clamp(2rem, 4.6vw, 4.146rem);
    height: auto;
  }

  /* Staged reveal. Opacity + translate only, never display/visibility, so the
     heading and links stay in the accessibility tree and the tab order the
     whole time. :focus-within is the escape hatch — a keyboard user who tabs
     to a CTA before scrolling gets it revealed rather than focusing something
     invisible. */
  .reveal {
    opacity: 0;
    transform: translateY(1.25rem);
    transition:
      opacity 700ms ease-out,
      transform 700ms ease-out;
  }

  .reveal.is-in,
  .reveal:focus-within {
    opacity: 1;
    transform: none;
  }

  .texture-full {
    opacity: 0;
    transition: opacity 600ms ease-out;
  }

  .texture-full.is-ready {
    opacity: 1;
  }

  /* The player's own fade lives in VimeoBackground. What matters here is only
     that it sits between the still and the scrim in DOM order, so the scrim
     darkens it on exactly the terms it darkens the photograph — and so the
     heart mask clips it, since a mask applies to everything an element paints,
     children included. */

  @media (prefers-reduced-motion: reduce) {
    .heart-hero {
      min-height: 0;
      aspect-ratio: 1440 / 860;
    }

    /* Except on a phone, where the comp's landscape band is 224px tall and
       the copy inside it overflowed into the fixed bar. Reduce Motion is a
       mainstream setting; it must not cost the reader the headline. */
    @media (width < 48rem) {
      .heart-hero {
        aspect-ratio: auto;
        min-height: 100svh;
      }
    }

    .heart-hero-stage {
      position: static;
      height: 100%;
    }

    /* That `height: 100%` resolves against the band, and on a phone the band
       has only a min-height — indefinite, so the percentage computes to
       `auto`, and since every child of the stage is absolutely positioned the
       box collapses to ZERO. Layout survives it: the mask is positioned
       against the section rather than the stage, so the collapse is
       invisible. Measurement does not. `heartEndPct` reads this box, saw a
       height of 0 and fell back to the comp's 187.2%, which on a 390x664
       phone is a 702x612 heart in a 664-tall band — its cleft and its point
       both on screen with green showing around them. That is the exact
       failure the height ratio was introduced to end, surviving in the one
       path where the stage had no height to measure.

       It must come BELOW the rule above, not inside the band's own phone
       block higher up: a media query adds no specificity, so at an equal
       (0,2,0) the later declaration wins and `height: 100%` would simply take
       it back. It did, for one build. */
    @media (width < 48rem) {
      .heart-hero-stage {
        height: 100svh;
      }
    }

    .reveal,
    .hero-bar,
    .texture-full {
      transition: none;
    }
  }
</style>
