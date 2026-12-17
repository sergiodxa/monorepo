/**
 * Route guard requiring a signed-in viewer. On failure, stores the current URL in the
 * `returnTo` cookie before redirecting home so the visitor lands back where they
 * started after signing in. It is also where a support visit is held to what the person allowed,
 * since every page and form of the signed-in app runs behind it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { redirect } from "@sdxc/http/response";

import visitRefused from "~/app/http/controllers/visit-refused";
import { getViewer } from "~/app/http/middleware/auth";
import { returnTo } from "~/app/initializers/cookies";
import { visitReaches } from "~/app/services/support/reach";
import routes from "~/routes/web";

/**
 * Requires a signed-in viewer, redirecting anonymous requests home with a `returnTo`
 * cookie set to the originally requested URL. A support visit goes through only where the
 * person's permissions reach, and reads a page saying so everywhere else.
 */
export let requireUser: Middleware = async (ctx, next) => {
	let viewer = getViewer();
	if (viewer?.visit && !visitReaches(viewer.visit.permissions, ctx.method, ctx.url)) {
		return visitRefused(ctx, viewer.email || viewer.name);
	}
	if (viewer) return next();

	let headers = new Headers();
	headers.set("Set-Cookie", await returnTo.serialize(ctx.url.pathname + ctx.url.search));
	return redirect(routes.home.href(), { status: redirect.Status.SeeOther, headers });
};

export default requireUser;
