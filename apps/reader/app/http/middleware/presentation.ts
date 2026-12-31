/**
 * Publishes how this reader's pages are painted, read off the `reader:presentation` cookie
 * before any controller runs, so the document shell writes the answer into the first byte
 * rather than correcting a page that has already been painted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { isFailure, wrap } from "@sdxc/result";
import { getContext } from "remix/middleware/async-context";

import type { Presentation } from "~/app/initializers/cookies";

import { PRESENTATION_COOKIE, readPresentation } from "~/app/initializers/cookies";

/**
 * How the page being rendered is painted. A page rendered outside a request, such as one shown
 * on its own in a browser of views, is painted with the defaults.
 */
export function getPresentation(): Presentation {
	let read = wrap(() => getContext().presentation as Presentation | undefined);
	return isFailure(read) || !read.data ? readPresentation(undefined) : read.data;
}

/** Resolves the request's presentation, falling back to the defaults for any value that is not one. */
export let presentation: Middleware = async (ctx, next) => {
	ctx.presentation = readPresentation(
		await PRESENTATION_COOKIE.parse(ctx.request.headers.get("Cookie")),
	);

	return next();
};

export default presentation;
