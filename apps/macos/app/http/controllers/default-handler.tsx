/**
 * The response for an address no route claims, rendered as a page of this app
 * rather than a bare status line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RequestContext } from "remix/router";

import NotFoundView from "~/resources/views/not-found";

import { page } from "./page";

/** Renders the not-found page, naming the path that missed so a bad URL is visible. */
export default function defaultHandler(ctx: RequestContext) {
	return page("Not found", <NotFoundView path={ctx.url.pathname} />, 404);
}
