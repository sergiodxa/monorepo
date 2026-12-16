/**
 * The external sign-in callback. Resolves the provider identity to a subject, issues
 * the authorization code for the request parked in the session, and answers the
 * relying party in the response mode it asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { badRequest } from "@sdxc/http/response/json";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { getAuthz } from "~/app/http/middleware/session";
import { completeProvedSignIn, proveFirstStep } from "~/app/http/responses/held-sign-in";
import { authorizationError } from "~/app/http/responses/subject-sign-in";
import { finishGitHubLogin, resolveGitHubSubject } from "~/app/services/github-login";
import { spendRateLimit } from "~/app/services/rate-limit";
import routes from "~/routes/web";

/**
 * GET /auth/:provider/callback — completes an external sign-in and answers the
 * relying party. The parked authorization request is read before the exchange, so a
 * callback with no request to answer is refused before the provider is contacted.
 */
export default createAction(routes.auth.providerCallback, async (ctx) => {
	ctx.log.set({ auth: { provider: ctx.params.provider } });

	let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
	if (limited) return limited;

	if (ctx.params.provider !== "github") {
		ctx.log.note("auth.provider.unknown");
		return badRequest({ message: "Invalid provider" });
	}

	let authz = getAuthz();
	if (!authz) {
		ctx.log.note("auth.provider.authz_missing");
		return badRequest({ message: "Invalid request" });
	}

	let identity = await finishGitHubLogin(ctx);
	if (isFailure(identity)) {
		ctx.log.note("auth.provider.callback_failed", { code: identity.error.code });
		return await authorizationError(ctx, authz, identity.error);
	}

	let subject = await resolveGitHubSubject(ctx.models, ctx.billing, identity.data);
	if (isFailure(subject)) {
		ctx.log.note("auth.provider.subject_unresolved", { code: subject.error.code });
		return await authorizationError(ctx, authz, subject.error);
	}

	return await completeProvedSignIn(ctx, authz, {
		...proveFirstStep(subject.data.id, "fed"),
		unnamed: subject.data.unnamed,
	});
});
