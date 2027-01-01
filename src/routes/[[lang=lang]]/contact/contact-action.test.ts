import { afterEach, expect, test, vi } from "vitest";
import { contactCopy } from "$lib/contact-copy";

vi.mock("$app/env/private", () => ({
  FORMS_INGEST_URL: "https://ingest.test/api/forms/vida",
  FORMS_INGEST_TOKEN: "test-token",
}));

import { actions } from "./+page.server";

afterEach(() => vi.unstubAllGlobals());

test.each([
  ["en", undefined, "/contact"],
  ["es", "es", "/es/contact"],
] as const)(
  "a rate-limited submit fails in the page's own language: %s",
  async (lang, param, path) => {
    const fetch = vi.fn(async () => new Response("{}", { status: 429 }));
    vi.stubGlobal("fetch", fetch);
    const url = new URL(`https://site.test${path}`);
    const body = new FormData();
    body.set("name", "Ana");
    body.set("email", "ana@example.com");
    body.set("message", "Hola");
    body.set("form_ts", String(Date.now() - 60_000));
    const event = {
      url,
      params: { lang: param },
      request: new Request(url, { method: "POST", body }),
      fetch,
      getClientAddress: () => "203.0.113.1",
    };
    const result = await actions.default!(event as never);
    expect(fetch).toHaveBeenCalled();
    expect(result).toMatchObject({ data: { error: contactCopy(lang).error } });
  },
);
