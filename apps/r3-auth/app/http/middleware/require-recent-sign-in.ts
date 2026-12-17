/**
 * Keeps the pages that can take an account away from its owner (its address, deleting it) behind
 * a sign-in made minutes ago, so a browser left open is not enough. It sends the person through
 * this server's own sign-in, and back to the page afterwards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { toMs } from "@sdxc/duration";
import { redirect } from "@sdxc/http/response";

import { setReturnTo } from "~/app/http/middleware/session";
import { isFresh } from "~/app/services/sign-in-age";
import routes from "~/routes/web";

/** How old the sign-in may be when the page opens, in seconds. */
export const RECENT_SIGN_IN = toMs("15 minutes") / 1000;

/** How old it may be when a form is sent, which leaves time to wait for a code and type it. */
export const RECENT_SIGN_IN_FOR_FORMS = toMs("45 minutes") / 1000;

/** Time left for what comes between signing in and opening the page. */
const CROSSING = toMs("1 minute") / 1000;

/** Asks the person to sign in again unless they did minutes ago. Runs after `requireSubject`. */
export const requireRecentSignIn: Middleware = (ctx, next) => {
	let opening = ctx.request.method === "GET";
	let limit = opening ? RECENT_SIGN_IN : RECENT_SIGN_IN_FOR_FORMS;
	if (isFresh(ctx.accountSession.authenticated_at, limit, Date.now())) return next();

	ctx.log.note("session.recent_sign_in_required");
	setReturnTo(ctx.url.pathname);
	return redirect(
		routes.authorize.href(null, { searchParams: { max_age: String(RECENT_SIGN_IN - CROSSING) } }),
		{ status: redirect.Status.SeeOther },
	);
};

export default requireRecentSignIn;
