/**
 * The end-session endpoint. `GET` answers an OpenID Connect RP-initiated logout: it
 * identifies the subject from an `id_token_hint` or the browser session, notifies every
 * other relying party over the back channel, deletes the subject's sessions, and either
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { badRequest } from "@sdxc/http/response/json";
import { isFailure } from "@sdxc/result";
import { patchCsp } from "@sdxc/security-headers/csp-patch";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import {
	destroySession,
	getAccessToken,
	getRefreshToken,
	unsetTokens,
} from "~/app/http/middleware/session";
import { LogoutQuerySchema } from "~/app/http/validators/logout";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { getSubjectFromAccessToken } from "~/app/services/access-token-claims";
import { OIDC } from "~/app/services/oidc-provider";
import LogoutView from "~/resources/views/logout";
import LogoutFrontchannelView from "~/resources/views/logout-frontchannel";
import routes from "~/routes/web";

/**
 * Headers that end the browser's relationship with this origin. Reserved for the branch
 * that navigates away: clearing site data while the front-channel iframes are still
 * loading would cut them off.
 */
const CLEAR_SITE_DATA: HeadersInit = { "Clear-Site-Data": '"*"' };

/**
 * Lets this response's iframes reach each relying party's front-channel logout URI, whose
 * origins only the logout itself knows; every other response keeps `frame-src` at its default.
 */
function admitFrontchannelFrames(ctx: AppContext, urls: OIDC.FrontchannelLogoutUrl[]): void {
	let origins = new Set<string>();
	for (let entry of urls) {
		let url = URL.parse(entry.url);
		if (url) origins.add(url.origin);
	}
	patchCsp(ctx, { reportOnlyPolicy: { frameSrc: [...origins] } });
}

/**
 * Renders the interactive sign-out confirmation, the answer to every request that
 * leaves the parameters or the subject undetermined: the person in front of the browser
 * can still answer the question the page asks.
 */
function confirmationPage(ctx: AppContext): Response | Promise<Response> {
	return ctx.render(
		<LogoutView
			assets={ctx.assets}
			documentTitle={ctx.intl.t("logout.documentTitle")}
			title={ctx.intl.t("logout.title")}
			description={ctx.intl.t("logout.description")}
			cta={ctx.intl.t("logout.cta")}
			cancel={ctx.intl.t("logout.cancel")}
		/>,
	);
}

/**
 * The address the browser continues to once logout has happened, with `state` echoed
 * back so a relying party can correlate the round trip. Falls back to this server's own
 * authorization endpoint, since `target` holds only addresses a client registered.
 */
function postLogoutUrl(ctx: AppContext, target: string | undefined, state?: string): string {
	let url = new URL(target ?? new URL(routes.authorize.index.href(), ctx.url.origin).toString());
	if (state) url.searchParams.set("state", state);
	return url.toString();
}

export default createController(routes.oidc.logout, {
	actions: {
		/**
		 * GET /oidc/logout — an RP-initiated logout, or the confirmation page when the
		 * request leaves the subject undetermined. Back-channel delivery uses recipient
		 * lists captured before the sessions were deleted; a refused request answers 400.
		 */
		index: async (ctx) => {
			let result = await validate(ctx.url.searchParams, LogoutQuerySchema);
			if (isFailure(result)) {
				ctx.log.note("oidc.logout.params_invalid");
				return confirmationPage(ctx);
			}

			let params = result.data;
			let accessToken = getAccessToken();
			let refreshToken = getRefreshToken();
			let sessionSubject = accessToken ? getSubjectFromAccessToken(accessToken) : null;

			if (!params.id_token_hint && !sessionSubject) {
				ctx.log.note("oidc.logout.hint_missing");
				return confirmationPage(ctx);
			}

			let logout: Awaited<ReturnType<OIDC["logout"]>>;
			let provider = createOidcProvider(ctx.models);

			try {
				logout = await provider.logout({
					idTokenHint: params.id_token_hint,
					postLogoutRedirectUri: params.post_logout_redirect_uri,
					sessionSubject: sessionSubject ?? undefined,
					clientId: params.client_id,
					state: params.state,
				});
			} catch (error) {
				if (error instanceof OIDC.InvalidRequestError) {
					ctx.log.set({ oidc: { error: "invalid_request" } });
					ctx.log.note("oidc.logout.refused", { reason: error.message });
					return badRequest({ error: "invalid_request", error_description: error.message });
				}

				throw error;
			}

			await provider.deliverBackchannelLogoutTokens(logout.subjectId, logout.backchannelSessions);

			if (refreshToken) await ctx.models.sessions.deleteByRefreshToken(refreshToken);

			ctx.log.set({
				subject: { id: logout.subjectId },
				logout: {
					backchannel_count: logout.backchannelSessions.length,
					frontchannel_count: logout.frontchannelUrls.length,
				},
			});
			ctx.log.note("oidc.logout.completed");

			unsetTokens();

			let redirectUri = postLogoutUrl(ctx, logout.redirectUri, params.state);

			if (logout.frontchannelUrls.length > 0) {
				admitFrontchannelFrames(ctx, logout.frontchannelUrls);
				return ctx.render(
					<LogoutFrontchannelView
						assets={ctx.assets}
						documentTitle={ctx.intl.t("logout.documentTitle")}
						title={ctx.intl.t("logout.progress.title")}
						signingOut={ctx.intl.t("logout.progress.description")}
						continueLabel={ctx.intl.t("logout.continue")}
						urls={logout.frontchannelUrls}
						redirectUri={redirectUri}
					/>,
				);
			}

			destroySession();

			return redirect(redirectUri, {
				status: redirect.Status.SeeOther,
				headers: CLEAR_SITE_DATA,
			});
		},

		/**
		 * POST /oidc/logout — signs the person out of this server itself and sends them
		 * back to the authorization endpoint. Back-channel tokens reach every relying
		 * party, sent while the session rows they are derived from still exist.
		 */
		action: async (ctx) => {
			let accessToken = getAccessToken();
			let refreshToken = getRefreshToken();

			if (accessToken && refreshToken) {
				let subjectId = getSubjectFromAccessToken(accessToken);

				if (subjectId) {
					await createOidcProvider(ctx.models).sendBackchannelLogoutTokens(subjectId);
				}

				await ctx.models.sessions.deleteByRefreshToken(refreshToken);
				ctx.log.set({ subject: { id: subjectId ?? undefined } });
				ctx.log.note("oidc.logout.completed");
				unsetTokens();
			}

			destroySession();

			return redirect(routes.authorize.index.href(), {
				status: redirect.Status.SeeOther,
				headers: CLEAR_SITE_DATA,
			});
		},
	},
});
