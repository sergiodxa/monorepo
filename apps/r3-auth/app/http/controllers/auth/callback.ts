/**
 * This server's own OAuth callback: the account area is reached through the same
 * authorization flow relying parties use, so this endpoint redeems that code and
 * stores the tokens in the browser session.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { badRequest } from "@sdxc/http/response/json";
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
import { createOidcProvider } from "~/app/models/oidc-storage";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import routes from "~/routes/web";

/**
 * GET /auth/callback — redeems this server's own authorization code and starts a
 * session. The exchange authenticates with this client's newest secret, the session begins only
 * once a refresh token comes back, and a failure logs the OAuth reason alone.
 */
export default createAction(routes.auth.callback, async (ctx) => {
	let code = ctx.url.searchParams.get("code");
	let state = ctx.url.searchParams.get("state");

	if (!code || !state) {
		ctx.log.note("auth.callback.params_missing");
		return badRequest({ message: "Missing code or state parameter" });
	}

	let authz = getAuthz();
	if (!authz) {
		ctx.log.note("auth.callback.authz_missing");
		return badRequest({ message: "Invalid request - no authorization session" });
	}

	if (authz.state !== state) {
		ctx.log.note("auth.callback.state_mismatch");
		return badRequest({ message: "Invalid state parameter" });
	}

	if (authz.clientId !== AUTH_SERVER_CLIENT_ID) {
		ctx.log.note("auth.callback.wrong_client", { client_id: authz.clientId });
		return badRequest({ message: "Invalid client" });
	}

	let secret = await ctx.models.clientSecrets.newest(AUTH_SERVER_CLIENT_ID);
	if (!secret) {
		ctx.log.warn("auth.callback.client_missing");
		return badRequest({ message: "Auth server client not found" });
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
			return badRequest({ message: "Failed to exchange authorization code" });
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

		return redirect(takeReturnTo() ?? routes.account.sessions.index.href(), {
			status: redirect.Status.SeeOther,
		});
	} catch (error) {
		ctx.log.warn("auth.callback.token_exchange_failed", {
			error: error instanceof Error ? error.message : "Unknown error",
		});
		return badRequest({ message: "Failed to exchange authorization code" });
	}
});
