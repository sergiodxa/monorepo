/**
 * Route guard for the signed-in area. Requires both tokens in the session, refreshes
 * the access token through the OIDC engine when it is close to expiring, resolves the
 * subject it names, and publishes it as `ctx.subject`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { redirect } from "@sdxc/http/response";

import type { SelectSession, SelectSubject } from "~/database/schema";

import {
	getAccessToken,
	getRefreshToken,
	setTokens,
	unsetTokens,
} from "~/app/http/middleware/session";
import { createOidcProvider } from "~/app/models/oidc-storage";
import {
	getSubjectFromAccessToken,
	isAccessTokenExpiringSoon,
} from "~/app/services/access-token-claims";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import routes from "~/routes/web";

declare module "@remix-run/fetch-router" {
	interface RequestContext {
		/** The signed-in subject, published by `requireSubject`. */
		subject: SelectSubject;
		/** The session this browser is signed in to the account area by, published by `requireSubject`. */
		accountSession: SelectSession;
	}
}

/**
 * Requires a signed-in subject whose session still exists, so a revoked one stops at its next
 * request. Refreshes the access token as this server's own client, writing both tokens back together.
 */
export const requireSubject: Middleware = async (ctx, next) => {
	let accessToken = getAccessToken();
	let refreshToken = getRefreshToken();

	if (!accessToken || !refreshToken) {
		ctx.log.note("session.tokens_missing");
		return redirect(routes.authorize.href(), { status: redirect.Status.SeeOther });
	}

	let session = await ctx.models.sessions.findByRefreshToken(refreshToken);
	if (
		!session ||
		session.expires_at <= Date.now() ||
		session.subject_id !== getSubjectFromAccessToken(accessToken)
	) {
		ctx.log.note("session.revoked_or_expired");
		unsetTokens();
		return redirect(routes.authorize.href(), { status: redirect.Status.SeeOther });
	}

	if (isAccessTokenExpiringSoon(accessToken)) {
		try {
			let secret = await ctx.models.clientSecrets.newest(AUTH_SERVER_CLIENT_ID);
			if (!secret) throw new Error("Auth server client not found");

			let tokens = await createOidcProvider(ctx.models).token({
				type: "refresh_token",
				refreshToken,
				clientId: AUTH_SERVER_CLIENT_ID,
				clientSecret: secret.secret,
			});

			/**
			 * The grant must answer with both tokens; anything short of that signals an
			 * engine bug, so the guard signs the session out wholesale.
			 */
			if (typeof tokens.access_token !== "string") throw new Error("No access token returned");
			if (!("refresh_token" in tokens)) throw new Error("No refresh token returned");
			if (typeof tokens.refresh_token !== "string") throw new Error("No refresh token returned");

			accessToken = tokens.access_token;
			setTokens(tokens.access_token, tokens.refresh_token);
			ctx.log.note("session.token_refreshed");
		} catch (error) {
			ctx.log.warn("session.token_refresh_failed", {
				error: error instanceof Error ? error.message : "Unknown error",
			});
			unsetTokens();
			return redirect(routes.authorize.href(), { status: redirect.Status.SeeOther });
		}
	}

	let subjectId = getSubjectFromAccessToken(accessToken);
	let subject = subjectId ? await ctx.models.subjects.find(subjectId) : null;

	if (!subject) {
		ctx.log.note("session.subject_not_found");
		unsetTokens();
		return redirect(routes.authorize.href(), { status: redirect.Status.SeeOther });
	}

	ctx.subject = subject;
	ctx.accountSession = session;
	ctx.log.set({ subject: { id: subject.id, role: subject.role } });

	return next();
};

export default requireSubject;
