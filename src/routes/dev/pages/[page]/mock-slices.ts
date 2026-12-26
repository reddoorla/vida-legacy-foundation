import type { SliceZone } from "@prismicio/client";

/* eslint-disable @typescript-eslint/no-explicit-any -- the editor's JSON, narrowed by `__TYPE__` below */

/**
 * The slices' committed mocks.json, as the slices receive them from Prismic.
 *
 * mocks.json holds the Type Builder's own format (`SharedSliceContent`); a
 * published document arrives in the API's. Only the field types this repo's
 * mocks use are read, and anything else throws, so a new one is not rendered
 * as an empty field that a test then passes over.
 */
function field(node: any, base: URL): unknown {
  switch (node.__TYPE__) {
    case "FieldContent":
    case "BooleanContent":
      return node.value;
    case "StructuredTextContent":
      return node.value.map(({ type, content }: any) => ({
        type,
        text: content.text,
        spans: (content.spans ?? []).map((s: any) =>
          typeof s.data === "string" ? { ...s, data: { label: s.data } } : s,
        ),
      }));
    case "ImageContent":
      return {
        id: node.url,
        // Absolute, as Prismic's are: PrismicImage parses it with `new URL`.
        url: new URL(node.url, base).href,
        alt: node.alt,
        copyright: null,
        dimensions: { width: node.width, height: node.height },
        edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
      };
    case "LinkContent":
      return { link_type: "Web", key: node.key, url: node.value.url };
    default:
      throw new Error(`mocks.json: no reading for a ${node.__TYPE__} field`);
  }
}

const models = import.meta.glob<{ id: string }>("/src/lib/slices/*/model.json", {
  eager: true,
  import: "default",
});
const mocks = import.meta.glob<any[]>("/src/lib/slices/*/mocks.json", {
  eager: true,
  import: "default",
});

/** A slice, or one with some of its mock's fields replaced. */
export type MockName = string | [name: string, primary: Record<string, unknown>];

/** `["stats_band", "lead_text:onDark"]` as a slice zone. */
export function mockSlices(names: readonly MockName[], base: URL): SliceZone {
  return names.map((entry, i) => {
    const [name, replaced] = typeof entry === "string" ? [entry, {}] : entry;
    const [type, variation = "default"] = name.split(":");
    const path = Object.keys(models).find((p) => models[p].id === type);
    const mock = path && mocks[path.replace("model.json", "mocks.json")];
    const found = mock && mock.find((m) => m.variation === variation);
    if (!found) throw new Error(`mocks.json: no ${name}`);
    return {
      id: `${type}$${i}`,
      slice_type: type,
      slice_label: null,
      variation,
      version: "initial",
      primary: {
        ...Object.fromEntries(Object.entries(found.primary).map(([k, v]) => [k, field(v, base)])),
        ...replaced,
      },
      items: found.items.map((item: any) =>
        Object.fromEntries(item.value.map(([k, v]: [string, any]) => [k, field(v, base)])),
      ),
    };
  }) as unknown as SliceZone;
}
