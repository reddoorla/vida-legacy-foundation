<script lang="ts">
  import { SliceZone } from "@prismicio/svelte";
  import { components } from "$lib/slices";

  let { data } = $props();
</script>

<!-- Internal tooling, not a page of the site (see /dev/a11y-fixtures). -->
<svelte:head>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<!-- As the real route renders it, so each band is a direct child of <main>. -->
<SliceZone slices={data.page.data.slices} {components} context={{ lang: data.lang }} />
