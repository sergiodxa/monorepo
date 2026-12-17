/**
 * `GET /auth/support`: where the identity provider sends a member of the support staff to start
 * a visit. It opens the app's ordinary sign-in with the visit named in `login_hint`, so the
 * provider still checks the visitor and the person's consent before the app signs anyone in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { contextOf } from "@sdxc/auth/remix/context";
import { redirect } from "@sdxc/http/response";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { agentIssuer } from "~/app/initializers/issuer";
import { relyingParty } from "~/app/initializers/relying-party";
import { isSupportHint } from "~/app/services/support/visit";
import routes from "~/routes/web";

/** What the provider sends: its own address, and the visit to start. */
const START_QUERY = s.object({ iss: s.string(), login_hint: s.string() });

/** Starts the visit's sign-in, or goes home when the address was not written by the provider. */
export default createAction(routes.supportVisit, async (ctx) => {
	let query = s.parseSafe(START_QUERY, Object.fromEntries(ctx.url.searchParams));

	if (
		!query.success ||
		query.value.iss !== agentIssuer().address ||
		!isSupportHint(query.value.login_hint)
	) {
		ctx.log.warn("support.start_refused");
		return redirect(routes.home.href(), { status: redirect.Status.SeeOther });
	}

	return relyingParty(ctx.url).authorize(contextOf(ctx), {
		authorizationParams: { login_hint: query.value.login_hint },
	});
});
