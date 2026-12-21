/**
 * Finishing a sign-in once a subject is known, however it was proved: issue the code for
 * the parked authorization request, alert and verify as a new sign-in does, and answer the
 * relying party in the mode it asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";

import type { AuthzState, SignInProof } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { OIDC } from "~/app/services/oidc-provider";

import { setHeldSignIn, unsetAuthz } from "~/app/http/middleware/session";
import { authorizationResponse } from "~/app/http/responses/authorization-response";
import { rememberSignIn } from "~/app/http/responses/last-sign-in";
import { askForSecondFactor, awaitsSecondFactor } from "~/app/http/responses/second-factor";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { rememberBrowserSession } from "~/app/services/browser-session";
import { sendVerificationEmail } from "~/app/services/email-verification";
import { notifyNewSignIn } from "~/app/services/sign-in-alert";
import { countSignIn } from "~/app/services/sign-in-count";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import routes from "~/routes/web";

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

/** A sign-in's proof as the engine records it on the session it opens. */
export function toAuthentication(
	proof: Pick<SignInProof, "authenticatedAt" | "secondFactorAt" | "methods" | "expiresAt">,
): OIDC.Authentication {
	return {
		authenticatedAt: proof.authenticatedAt === null ? null : new Date(proof.authenticatedAt),
		secondFactorAt: proof.secondFactorAt === null ? null : new Date(proof.secondFactorAt),
		methods: proof.methods,
		expiresAt: proof.expiresAt === undefined ? null : new Date(proof.expiresAt),
	};
}

/**
 * Issues the authorization code for a subject already proved and answers the relying
 * party, unless it waits for a second step or for its person to keep the account. The parked request is cleared once
 * answered, unless this server's own client still needs it downstream.
 */
export async function completeSubjectSignIn(
	ctx: AppContext,
	authz: AuthzState,
	proof: SignInProof,
): Promise<Response> {
	if (await awaitsSecondFactor(ctx, authz, proof)) {
		return askForSecondFactor(ctx, { ...proof, unnamed: false });
	}

	let { subjectId } = proof;
	let subject = await ctx.models.subjects.find(subjectId);
	if (subject && subject.deletes_at !== null) {
		setHeldSignIn({ ...proof, unnamed: false, issuedAt: Date.now(), step: "keep-account" });
		ctx.log.note("account.keep_asked");
		return redirect(routes.keepAccount.index.href(), { status: redirect.Status.SeeOther });
	}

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
		authentication: toAuthentication(proof),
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

	rememberBrowserSession(result.data.sessionId, subjectId);

	if (!proof.renewed) {
		await countSignIn(ctx, proof.methods);
		ctx.audit.person("sign_in.completed", subjectId, {
			clientId: authz.clientId,
			details: { method: proof.methods[0] },
		});
		await notifyNewSignIn(ctx, subjectId);
		await sendVerificationEmail(ctx, subjectId);
	}

	if (authz.clientId !== AUTH_SERVER_CLIENT_ID) unsetAuthz();

	let response = await authorizationResponse(
		ctx,
		result.data.redirectUri,
		result.data.params,
		result.data.responseMode,
	);
	return proof.renewed ? response : await rememberSignIn(response, proof.methods);
}
