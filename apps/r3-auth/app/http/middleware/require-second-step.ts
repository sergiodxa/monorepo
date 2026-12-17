/**
 * Keeps the pages that decide who gets in (the admin area, a person's passkeys) behind the
 * second step, however the browser signed in. It sends the person through this server's own
 * sign-in for one, which asks only for the code, and back to the page afterwards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware, RequestContext } from "remix/router";

import { toMs } from "@sdxc/duration";
import { redirect } from "@sdxc/http/response";

import { setReturnTo } from "~/app/http/middleware/session";
import { MFA_CONTEXT } from "~/config/oidc";
import routes from "~/routes/web";

/** Time left for what comes after the page, so a proof accepted here is not stale on arrival. */
const CROSSING_MS = toMs("1 minute");

/** Asks for the second step unless this session passed it. Runs after `requireSubject`. */
export const requireSecondStep: Middleware = (ctx, next) => {
	if (ctx.accountSession.second_factor_at !== null) return next();

	ctx.log.note("two_step.required");
	if (ctx.request.method === "GET") setReturnTo(ctx.url.pathname);
	return redirect(routes.authorize.href(null, { searchParams: { acr_values: MFA_CONTEXT } }), {
		status: redirect.Status.SeeOther,
	});
};

/**
 * Asks for the second step again unless it was passed inside `maxAge` milliseconds, for the one
 * action a session left open must not reach. Runs after `requireSubject`, on a GET alone.
 */
export function requireRecentSecondStep(maxAge: number): Middleware {
	return (ctx, next) => {
		let provedAt = ctx.accountSession.second_factor_at;
		if (provedAt !== null && Date.now() - provedAt < maxAge - CROSSING_MS) return next();

		ctx.log.note("two_step.recent_required");
		setReturnTo(ctx.url.pathname);
		let searchParams = {
			acr_values: MFA_CONTEXT,
			max_age: String(Math.floor((maxAge - CROSSING_MS) / 1000)),
		};
		return redirect(routes.authorize.href(null, { searchParams }), {
			status: redirect.Status.SeeOther,
		});
	};
}

/**
 * Asks for the second step of anyone who has an authenticator, so an inbox or a password alone
 * cannot add a way in that outlives it. Someone without one passes.
 */
export const requireSecondStepWhenOn: Middleware = async (ctx: RequestContext, next) => {
	let authenticator = await ctx.models.authenticators.findBySubject(ctx.subject.id);
	return authenticator ? await requireSecondStep(ctx, next) : await next();
};

export default requireSecondStep;
