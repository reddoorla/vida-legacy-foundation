import { describe, it, expect, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { beforeNavigate, goto } from "$app/navigation";

vi.mock("$app/navigation", () => ({
  afterNavigate: vi.fn(),
  beforeNavigate: vi.fn(),
  onNavigate: vi.fn(),
  goto: vi.fn(() => Promise.resolve()),
  refreshAll: vi.fn(() => Promise.resolve()),
}));
vi.mock("$app/state", () => ({
  page: { data: {}, url: new URL("https://example.com/"), params: {}, status: 200 },
}));
vi.mock("$app/env/public", () => ({ PUBLIC_TURNSTILE_SITE_KEY: undefined }));

const page = createRawSnippet(() => ({ render: () => "<p>page</p>" }));

// The layout pulls in most of the site, and importing it inside the first test
// once ran past that test's timeout under whole-suite load: its `goto` then
// landed in the second test and failed that one too (#129).
let Layout: typeof import("./+layout.svelte").default;
beforeAll(async () => {
  ({ default: Layout } = await import("./+layout.svelte"));
}, 120_000);
beforeEach(() => {
  vi.mocked(goto).mockClear();
  vi.mocked(beforeNavigate).mockClear();
});
afterEach(() => cleanup());

function endPreview(path: string) {
  window.history.replaceState(null, "", path);
  window.dispatchEvent(new CustomEvent("prismicPreviewEnd", { cancelable: true }));
}

describe("ending a Prismic preview on SvelteKit 3", () => {
  it("navigates with kit 3's options: reset false, never noScroll or keepFocus", () => {
    render(Layout, { data: { isPreviewSession: true, publishedPages: [] }, children: page });
    endPreview("/preview/about");

    expect(goto).toHaveBeenCalledTimes(1);
    const [url, opts] = vi.mocked(goto).mock.calls[0];
    expect(String(url)).toBe(`${window.location.origin}/about`);
    expect(opts).toMatchObject({ reset: false, refreshAll: true });
    expect(opts).not.toHaveProperty("noScroll");
    expect(opts).not.toHaveProperty("keepFocus");
  });

  it("strips a bare /preview to the home page", () => {
    render(Layout, { data: { isPreviewSession: true, publishedPages: [] }, children: page });
    endPreview("/preview");

    expect(String(vi.mocked(goto).mock.calls[0][0])).toBe(`${window.location.origin}/`);
  });

  it("mounts nothing that listens when there is no preview session", () => {
    render(Layout, { data: { isPreviewSession: false, publishedPages: [] }, children: page });
    endPreview("/about");

    expect(goto).not.toHaveBeenCalled();
  });

  /** Runs a navigation from the preview route to the live one past every guard
   *  the layout registered; answers whether one of them cancelled it. */
  function navigateOutOfPreview() {
    const cancel = vi.fn();
    const nav = {
      type: "goto",
      from: { params: { preview: "preview" }, url: new URL("https://example.com/preview/about") },
      to: { params: {}, url: new URL("https://example.com/about") },
      cancel,
    };
    for (const [guard] of vi.mocked(beforeNavigate).mock.calls) guard(nav as never);
    return cancel.mock.calls.length > 0;
  }

  it("lets the end-of-preview navigation out, and only that one", () => {
    render(Layout, { data: { isPreviewSession: true, publishedPages: [] }, children: page });
    // While previewing, a plain link is kept inside the preview.
    expect(navigateOutOfPreview()).toBe(true);
    expect(String(vi.mocked(goto).mock.calls[0][0])).toBe("https://example.com/preview/about");

    endPreview("/preview/about");
    expect(navigateOutOfPreview()).toBe(false);
    // Spent: the next link is an ordinary one again.
    expect(navigateOutOfPreview()).toBe(true);
  });
});
