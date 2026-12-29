import { describe, expect, it } from "vitest";

import { load } from "./+page.server";

type Event = Parameters<typeof load>[0];

const ask = (parent: () => Promise<unknown>) =>
  load({
    params: { page: "about" },
    url: new URL("http://localhost/dev/pages/about"),
    parent,
  } as unknown as Event);

describe("/dev/pages/[page]", () => {
  it("gives nothing away when the /dev guard refuses", async () => {
    // Kit runs the two loads side by side and serves each one's data, so a page
    // that does not wait for the guard answers in __data.json on a live site.
    await expect(ask(() => Promise.reject(new Error("refused")))).rejects.toThrow("refused");
  });

  it("draws both of the card rows the about page has", async () => {
    const data = await ask(() => Promise.resolve({}));
    const styles = data.page.data.slices
      .filter((s) => s.slice_type === "person_grid")
      .map((s) => (s.primary as { style?: string }).style);
    expect(styles).toEqual(["leadership", "board"]);
  });
});
