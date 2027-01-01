/**
 * The external sign-in callback. Resolves the provider identity to a subject and continues the
 * sign-in parked in the session, or asks for the address to be proved first. The same address
 * also answers for an account being connected from the account area.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { getAuthz, isLinking } from "~/app/http/middleware/session";
import { askToConfirm } from "~/app/http/responses/connect-confirm";
import { completeProvedSignIn, proveFirstStep } from "~/app/http/responses/held-sign-in";
import { reservedAddressPage } from "~/app/http/responses/reserved-address";
import { signInProblemPage } from "~/app/http/responses/sign-in-problem-page";
import { authorizationError } from "~/app/http/responses/subject-sign-in";
import { finishGitHubLogin, resolveGitHubSubject } from "~/app/services/github-login";
import { spendRateLimit } from "~/app/services/rate-limit";
import { ReservedAddressError } from "~/app/services/reserved-address";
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
		return signInProblemPage(ctx, "failed");
	}

	if (isLinking(ctx.url.searchParams.get("state"))) {
		return redirect(`${routes.account.connectionFinish.href()}${ctx.url.search}`, {
			status: redirect.Status.SeeOther,
		});
	}

	let authz = getAuthz();
	if (!authz) {
		ctx.log.note("auth.provider.authz_missing");
		return signInProblemPage(ctx, "expired");
	}

	let identity = await finishGitHubLogin(ctx);
	if (isFailure(identity)) {
		ctx.log.note("auth.provider.callback_failed", { code: identity.error.code });
		return await authorizationError(ctx, authz, identity.error);
	}

	let subject = await resolveGitHubSubject(ctx, identity.data);
	if (isFailure(subject)) {
		if (subject.error instanceof ReservedAddressError) {
			return await reservedAddressPage(ctx, subject.error.as);
		}
		ctx.log.note("auth.provider.subject_unresolved", { code: subject.error.code });
		return await authorizationError(ctx, authz, subject.error);
	}

	if (subject.data.kind === "confirm") {
		return await askToConfirm(ctx, subject.data.identity, subject.data.address);
	}

	return await completeProvedSignIn(ctx, authz, {
		...proveFirstStep(subject.data.id, "fed"),
		unnamed: subject.data.unnamed,
	});
});
