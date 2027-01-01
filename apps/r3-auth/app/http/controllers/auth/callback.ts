/**
 * This server's own OAuth callback: the account area is reached through the same
 * authorization flow relying parties use, so this endpoint redeems that code and
 * stores the tokens in the browser session.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createAction } from "remix/router";

import {
	getAuthz,
	getRefreshToken,
	getSignedInSessionId,
	rotateSession,
	setTokens,
	takeReturnTo,
	unsetAuthz,
} from "~/app/http/middleware/session";
import { signInProblemPage } from "~/app/http/responses/sign-in-problem-page";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import routes from "~/routes/web";

/**
 * GET /auth/callback — redeems this server's own authorization code and starts a
 * session, which begins only once a refresh token comes back. A failure shows a page to start
 * again from and logs the reason; reloading a callback that worked leads to the account.
 */
export default createAction(routes.auth.callback, async (ctx) => {
	let code = ctx.url.searchParams.get("code");
	let state = ctx.url.searchParams.get("state");

	if (!code || !state) {
		ctx.log.note("auth.callback.params_missing");
		return signInProblemPage(ctx, "failed");
	}

	let authz = getAuthz();
	if (!authz) {
		if (getRefreshToken()) {
			ctx.log.note("auth.callback.already_signed_in");
			return redirect(routes.account.profile.href(), { status: redirect.Status.SeeOther });
		}

		ctx.log.note("auth.callback.authz_missing");
		return signInProblemPage(ctx, "expired");
	}

	if (authz.state !== state) {
		ctx.log.note("auth.callback.state_mismatch");
		return signInProblemPage(ctx, "failed");
	}

	if (authz.clientId !== AUTH_SERVER_CLIENT_ID) {
		ctx.log.note("auth.callback.wrong_client", { client_id: authz.clientId });
		return signInProblemPage(ctx, "failed");
	}

	let secret = await ctx.models.clientSecrets.newest(AUTH_SERVER_CLIENT_ID);
	if (!secret) {
		ctx.log.warn("auth.callback.client_missing");
		return signInProblemPage(ctx, "failed");
	}

	try {
		let tokens = await createOidcProvider(ctx.models).token({
			type: "authorization_code",
			code,
			redirectUri: authz.redirectUri,
			clientId: AUTH_SERVER_CLIENT_ID,
			clientSecret: secret.secret,
		});

		if (!("refresh_token" in tokens) || typeof tokens.refresh_token !== "string") {
			ctx.log.warn("auth.callback.refresh_token_missing");
			return signInProblemPage(ctx, "failed");
		}

		/** The session this one takes over from is closed, unless it is also the browser's own. */
		let replaced = getRefreshToken();
		let earlier = replaced ? await ctx.models.sessions.findByRefreshToken(replaced) : null;
		if (earlier && earlier.id !== getSignedInSessionId()) {
			await ctx.models.sessions.delete(earlier.id);
		}

		unsetAuthz();
		rotateSession();
		setTokens(tokens.access_token, tokens.refresh_token);

		ctx.log.note("auth.callback.completed");

		return redirect(takeReturnTo() ?? routes.account.profile.href(), {
			status: redirect.Status.SeeOther,
		});
	} catch (error) {
		ctx.log.warn("auth.callback.token_exchange_failed", {
			error: error instanceof Error ? error.message : "Unknown error",
		});
		return signInProblemPage(ctx, "failed");
	}
});
