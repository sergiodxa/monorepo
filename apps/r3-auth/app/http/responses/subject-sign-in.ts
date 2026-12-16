/**
 * Finishing a sign-in once a subject is known, however it was proved: issue the code for
 * the parked authorization request, alert and verify as a new sign-in does, and answer the
 * relying party in the mode it asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { AuthzState } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";

import { unsetAuthz } from "~/app/http/middleware/session";
import { authorizationResponse } from "~/app/http/responses/authorization-response";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { sendVerificationEmail } from "~/app/services/email-verification";
import { notifyNewSignIn } from "~/app/services/sign-in-alert";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";

/**
 * Sends a failed sign-in back to the relying party as an OAuth error, in the response
 * mode its authorization request asked for.
 *
 * @param error - The OAuth error code and the description shown to the person.
 */
export async function authorizationError(
	ctx: AppContext,
	authz: AuthzState,
	error: { code: string; description: string },
): Promise<Response> {
	return await authorizationResponse(
		ctx,
		authz.redirectUri,
		{ error: error.code, error_description: error.description, state: authz.state },
		authz.responseMode,
	);
}

/**
 * Issues the authorization code for a subject already proved and answers the relying
 * party. The parked request is cleared once answered, unless this server's own client
 * still needs it downstream.
 */
export async function completeSubjectSignIn(
	ctx: AppContext,
	authz: AuthzState,
	subjectId: string,
): Promise<Response> {
	let oidc = createOidcProvider(ctx.models);

	let result = await oidc.loginWithProvider({
		subjectId,
		clientId: authz.clientId,
		ip: ctx.ip?.toString() ?? null,
		ua: ctx.request.headers.get("user-agent"),
		redirectUri: authz.redirectUri,
		state: authz.state,
		nonce: authz.nonce,
		scope: authz.scope,
		responseMode: authz.responseMode,
		pkce: authz.codeChallenge
			? { challenge: authz.codeChallenge, method: authz.codeChallengeMethod ?? "S256" }
			: null,
	});

	if (isFailure(result)) {
		ctx.log.warn("auth.login_failed", { code: result.error.code });
		return await authorizationError(ctx, authz, {
			code: result.error.code,
			description: result.error.description,
		});
	}

	ctx.log.set({ subject: { id: subjectId } });
	ctx.log.note("auth.login_completed");

	await notifyNewSignIn(ctx, subjectId);

	await sendVerificationEmail(ctx, subjectId);

	if (authz.clientId !== AUTH_SERVER_CLIENT_ID) unsetAuthz();

	return await authorizationResponse(
		ctx,
		result.data.redirectUri,
		result.data.params,
		result.data.responseMode,
	);
}
