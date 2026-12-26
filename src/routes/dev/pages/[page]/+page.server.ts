import { error } from "@sveltejs/kit";

import { DEFAULT_LANG } from "$lib/locale";
import { mockSlices } from "./mock-slices";

/**
 * The published pages' slice lists, filled from the slices' committed
 * mocks.json and rendered straight into <main> as the real route renders them.
 *
 * The gate reads these instead of the live pages (#93). What it holds about a
 * page's composition (`main > section` rules, the band after the hero, a card
 * row) would otherwise be true or false by what the client last published, and
 * an edit in Prismic turned the next unrelated PR red. /dev/a11y-fixtures
 * cannot stand in: it wraps each slice in a box of its own.
 *
 * A copy of the lists, on purpose: they need not follow every edit the client
 * makes, only keep the bands the tests look at.
 */
const PAGES: Record<string, string[]> = {
  home: [
    "heart_hero",
    "lead_text:onDark",
    "icon_columns",
    "section_grid:onDark",
    "image_band",
    "cta_banner:onDark",
    "stats_band",
    "lead_text:statement",
    "cta_banner:onCream",
    "testimonial:onCream",
  ],
  about: ["page_masthead", "statement_panel", "person_grid", "cta_banner:onCream"],
};

export function load({ params, url }) {
  const names = PAGES[params.page];
  if (!names) error(404, "Not found");
  return {
    title: `Fixture: ${params.page}`,
    meta_description: "The published page's slices, from committed mocks.",
    lang: DEFAULT_LANG,
    page: { data: { slices: mockSlices(names, url) } },
  };
}
