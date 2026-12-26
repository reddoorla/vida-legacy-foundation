import { error } from "@sveltejs/kit";
import {
  NotFoundError,
  ParsingError,
  PreviewTokenExpiredError,
  RefExpiredError,
  RefNotFoundError,
  RepositoryNotFoundError,
} from "@prismicio/client";
import { redirectToPreviewURL } from "@prismicio/svelte/kit";
import { createClient, linkResolver } from "$lib/prismicio";
import type { RequestHandler } from "./$types";

/** Prismic refused what the link carried: a token or document id that is
 *  malformed, expired or unknown. RepositoryNotFoundError extends NotFoundError
 *  but means the site is misconfigured, so it is not the link's fault. */
const isBadLink = (err: unknown) =>
  (err instanceof NotFoundError && !(err instanceof RepositoryNotFoundError)) ||
  err instanceof ParsingError ||
  err instanceof PreviewTokenExpiredError ||
  err instanceof RefExpiredError ||
  err instanceof RefNotFoundError;

export const GET: RequestHandler = async ({ fetch, request, cookies }) => {
  const client = createClient({ fetch });

  // The helper takes no resolver of its own, and this client is routes-free
  // (see $lib/prismicio), so without help every preview would land on "/".
  // Hand it a client whose resolvePreviewURL carries the locale-aware
  // linkResolver: an es-mx document previews at its "/es/…" URL.
  try {
    return await redirectToPreviewURL({
      client: {
        resolvePreviewURL: (args) => client.resolvePreviewURL({ ...args, linkResolver }),
      },
      request,
      cookies,
    });
  } catch (err) {
    // `token` and `documentId` come from the query string, so a refusal of
    // either is a bad request. An outage still surfaces as a 5xx.
    if (isBadLink(err)) error(400, "This preview link is invalid or has expired");
    throw err;
  }
};
