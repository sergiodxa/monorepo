/**
 * The authorization endpoint. `GET` validates a request, enforces `prompt`, issues a
 * code straight away for somebody already signed in (SSO), and otherwise parks the
 * request in the session and renders the first step of the sign-in page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { randomToken } from "@sdxc/crypto";
import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import type { AuthzState, ResponseMode } from "~/app/http/middleware/session";
import type { AuthorizeQuery } from "~/app/http/validators/authorize";
import type { AppContext } from "~/app/initializers/router";
import type { OIDC } from "~/app/services/oidc-provider";

import { getAccessToken, setAuthz } from "~/app/http/middleware/session";
import { authorizationResponse } from "~/app/http/responses/authorization-response";
import { brokenLinkPage } from "~/app/http/responses/broken-link-page";
import { awaitsContinue, continuePage } from "~/app/http/responses/continue-page";
import { askForSecondFactor, requiresSecondFactor } from "~/app/http/responses/second-factor";
import { signInPage } from "~/app/http/responses/sign-in-page";
import { toAuthentication } from "~/app/http/responses/subject-sign-in";
import { AuthorizeQuerySchema } from "~/app/http/validators/authorize";
import { redirectUrisOf } from "~/app/models/clients";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { getBrowserSession } from "~/app/services/browser-session";
import { startGitHubLogin } from "~/app/services/github-login";
import { spendRateLimit } from "~/app/services/rate-limit";
import { MFA_CONTEXT } from "~/config/oidc";
import routes from "~/routes/web";

/** PKCE challenge methods this server implements, as discovery advertises them. */
const CODE_CHALLENGE_METHODS: readonly string[] = ["S256", "plain"];

/**
 * The scope this server's own sign-in asks for. `offline_access` earns the refresh
 * token the account area renews with, so a person stays signed in past the hour their
 * first access token lasts.
 */
const SELF_LOGIN_SCOPE = "openid offline_access";

/** Whether something proved at `at` is recent enough for the `max_age` a request set. */
function isFresh(at: number | null, maxAge: number | undefined, now: number): boolean {
	if (maxAge === undefined) return true;
	return at !== null && now - at <= maxAge * 1000;
}

/**
 * The PKCE challenge an authorization request commits to. RFC 7636 §4.3 defaults the
 * method to `plain` when omitted; this server defaults to `S256`, the stronger of the
 * two and the one every client library sending a challenge here uses.
 *
 * @returns The challenge; `undefined` for a request carrying none, whose code redeems with the verifier omitted, and `null` for a method beyond the two implemented here.
 */
function readPkce(query: AuthorizeQuery): OIDC.Pkce | null | undefined {
	if (!query.code_challenge) return undefined;

	let method = query.code_challenge_method ?? "S256";
	if (!CODE_CHALLENGE_METHODS.includes(method)) return null;

	return { challenge: query.code_challenge, method: method as OIDC.Pkce["method"] };
}

/**
 * Sends an OAuth error back to the client's redirect URI, in the response mode it
 * asked for. Callers validate the redirect URI against the registration first, so an
 * error only ever reaches an address the client registered.
 */
async function errorRedirect(
	ctx: AppContext,
	query: { redirect_uri: string; state: string; response_mode: ResponseMode },
	error: string,
	description: string,
): Promise<Response> {
	return await authorizationResponse(
		ctx,
		query.redirect_uri,
		{ state: query.state, error, error_description: description },
		query.response_mode,
	);
}

/**
 * Starts this server's own sign-in: ensures its client registration exists, parks an
 * authorization request for it, and redirects to itself carrying that request, so a
 * bare `/authorize` reaches the account area through the same flow relying parties use.
 *
 * @param secondStep - Whether this sign-in must pass the second step.
 */
async function selfRedirect(ctx: AppContext, secondStep: boolean): Promise<Response> {
	let client = unwrap(await ctx.models.clients.ensureAuthServerClient(ctx.url));
	let state = randomToken();

	setAuthz({ clientId: client.id, state, redirectUri: client.redirect_uri });

	let url = new URL(routes.authorize.href(), ctx.url.origin);
	url.searchParams.set("response_type", "code");
	url.searchParams.set("client_id", client.id);
	url.searchParams.set("redirect_uri", client.redirect_uri);
	url.searchParams.set("state", state);
	url.searchParams.set("scope", SELF_LOGIN_SCOPE);
	if (secondStep) url.searchParams.set("acr_values", MFA_CONTEXT);

	ctx.log.set({ client: { id: client.id } });
	ctx.log.note("oidc.authorize.self_redirect");

	return redirect(url.toString(), { status: redirect.Status.SeeOther });
}

/**
 * GET /authorize — validates an authorization request and either answers it with
 * a code (SSO) or renders the sign-in page. Redirect URIs match the registration
 * exactly, and the IP budget is spent on the first request carrying parameters.
 */
export default createAction(routes.authorize, async (ctx) => {
	let session = await getBrowserSession(ctx);
	let subjectId = session?.subjectId ?? null;
	if (subjectId) ctx.log.set({ subject: { id: subjectId } });

	let result = await validate(ctx.url.searchParams, AuthorizeQuerySchema);

	if (isFailure(result)) {
		let secondStep = ctx.url.searchParams.get("acr_values") === MFA_CONTEXT;
		if (subjectId && getAccessToken() && !secondStep) {
			ctx.log.note("oidc.authorize.already_signed_in");
			return redirect(routes.account.sessions.index.href(), {
				status: redirect.Status.SeeOther,
			});
		}

		return await selfRedirect(ctx, secondStep);
	}

	let query = result.data;
	ctx.log.set({ client: { id: query.client_id } });

	let limited = await spendRateLimit(ctx.limiters.authorize, addressKey(ctx.ip));
	if (limited) return limited;

	let client = await ctx.models.clients.find(query.client_id);
	if (!client) {
		ctx.log.note("oidc.authorize.client_unknown");
		return brokenLinkPage(ctx, null);
	}

	if (!redirectUrisOf(client).includes(query.redirect_uri)) {
		ctx.log.note("oidc.authorize.redirect_uri_mismatch", {
			redirectUri: query.redirect_uri.split("?", 1)[0],
		});
		return brokenLinkPage(ctx, client);
	}

	if (query.scope.ignored.length > 0) {
		ctx.log.note("oidc.authorize.scope_ignored", { ignored: query.scope.ignored.join(" ") });
	}

	let pkce = readPkce(query);
	if (pkce === null) {
		ctx.log.set({ oidc: { error: "invalid_request" } });
		ctx.log.note("oidc.authorize.code_challenge_method_unsupported");
		return await errorRedirect(ctx, query, "invalid_request", "Unsupported code_challenge_method");
	}

	let silent = query.prompt?.includes("none") ?? false;
	if (silent && !session) {
		ctx.log.set({ oidc: { error: "login_required" } });
		return await errorRedirect(ctx, query, "login_required", "User is not authenticated");
	}

	let authz: AuthzState = {
		clientId: query.client_id,
		state: query.state,
		redirectUri: query.redirect_uri,
		nonce: query.nonce,
		scope: query.scope.granted,
		responseMode: query.response_mode,
		prompt: query.prompt,
		codeChallenge: pkce?.challenge,
		codeChallengeMethod: pkce?.method,
		acrValues: query.acr_values,
		maxAge: query.max_age,
	};

	let now = Date.now();
	let twoSteps = requiresSecondFactor(client, query.acr_values);
	let forceLogin = query.prompt?.includes("login") ?? false;

	if (session && !forceLogin && twoSteps) {
		let { secondFactorAt } = session;
		if (secondFactorAt === null || !isFresh(secondFactorAt, query.max_age, now)) {
			if (silent) {
				ctx.log.set({ oidc: { error: "interaction_required" } });
				return await errorRedirect(
					ctx,
					query,
					"interaction_required",
					"A second authentication step is required",
				);
			}

			setAuthz(authz);
			return askForSecondFactor(ctx, {
				...session,
				passkeySince: null,
				renewed: true,
				unnamed: false,
			});
		}
	}

	let stale =
		session !== null &&
		!isFresh(session.secondFactorAt ?? session.authenticatedAt, query.max_age, now);
	if (stale && silent) {
		ctx.log.set({ oidc: { error: "login_required" } });
		return await errorRedirect(ctx, query, "login_required", "The sign-in is too old");
	}

	if (session && !forceLogin && !stale) {
		if (await awaitsContinue(ctx, session.subjectId, client)) {
			if (silent) {
				ctx.log.set({ oidc: { error: "interaction_required" } });
				return await errorRedirect(
					ctx,
					query,
					"interaction_required",
					"The person has not used this application yet",
				);
			}

			let page = await continuePage(ctx, { client, authz, subjectId: session.subjectId });
			if (page) return page;
		}

		let code = await createOidcProvider(ctx.models).generateAuthzCode({
			subjectId: session.subjectId,
			clientId: client.id,
			ip: ctx.ip?.toString() ?? null,
			ua: ctx.request.headers.get("user-agent"),
			redirectUri: query.redirect_uri,
			state: query.state,
			nonce: query.nonce,
			scope: query.scope.granted,
			responseMode: query.response_mode,
			pkce,
			authentication: toAuthentication(session),
		});

		if (code.status === "failure") {
			ctx.log.set({ oidc: { error: code.error.code } });
			ctx.log.warn("oidc.authorize.sso_code_failed");
			return await errorRedirect(ctx, query, code.error.code, code.error.description);
		}

		ctx.log.note("oidc.authorize.sso_code_issued");

		return await authorizationResponse(
			ctx,
			code.data.redirectUri,
			code.data.params,
			code.data.responseMode,
		);
	}

	ctx.log.note("oidc.authorize.session_started");
	setAuthz(authz);

	if (query.provider === "github") {
		ctx.log.set({ auth: { provider: "github" } });
		ctx.log.note("auth.login_started");
		return await startGitHubLogin(ctx);
	}

	return signInPage(ctx, client, authz);
});
