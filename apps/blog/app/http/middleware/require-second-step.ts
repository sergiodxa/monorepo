/**
 * Opens the CMS only to a sign-in that took a second step, however the person proved the first
 * one. It runs after the admin check, so a reader who signs in is never asked for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { contextOf } from "@sdxc/auth/remix/context";
import { redirect } from "@sdxc/http/response";

import { passedSecondStep } from "~/app/http/middleware/auth";
import { parseReturnPath } from "~/app/http/return-path";
import { relyingParty } from "~/app/initializers/relying-party";
import routes from "~/routes/web";

/** What an authorization request names to ask the provider for a second step. */
export const SECOND_STEP_ACR = ["mfa"];

/**
 * Sends a page load straight to the provider, which asks someone signed in there for the code
 * alone and brings them back. Any other request gets the page that offers it, since only a page
 * load can leave this origin.
 */
let requireSecondStep: Middleware = async (ctx, next) => {
	if (passedSecondStep()) return next();

	let here = ctx.method === "GET" ? parseReturnPath(`${ctx.url.pathname}${ctx.url.search}`) : null;
	ctx.log.note("auth.second_step_required");

	if (here !== null && ctx.request.headers.get("Sec-Fetch-Dest") === "document") {
		return relyingParty(ctx.url).authorize(contextOf(ctx), {
			returnTo: here,
			acrValues: SECOND_STEP_ACR,
		});
	}

	return redirect(routes.auth.secondStep.index.href(null, { searchParams: { next: here } }), {
		status: redirect.Status.SeeOther,
	});
};

export default requireSecondStep;
