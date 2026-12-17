/**
 * The boundary of a support visit: every request a visitor makes is measured against what the
 * reader allowed before any controller runs, forms and frames included. It is the last
 * middleware of the router, so the page saying why can be drawn with the app's own renderer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import visitRefused from "~/app/http/controllers/visit-refused";
import { visitReaches } from "~/app/services/support/reach";
import { getVisitedViewer } from "~/app/services/support/visited-viewer";

/** Refuses what a visit does not reach, and lets everybody who is here as themselves through. */
export let visitReach: Middleware = (ctx, next) => {
	let visited = getVisitedViewer();
	if (visited === null) return next();
	if (visitReaches(visited.visit.permissions, ctx.method, ctx.url)) return next();

	ctx.log.note("support.refused", { method: ctx.method });
	return visitRefused(ctx, visited.email || visited.name);
};

export default visitReach;
