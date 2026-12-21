/**
 * The token endpoint: exchanges an authorization code, a refresh token, or client
 * credentials for tokens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { badRequest, internalServerError, ok, unauthorized } from "@sdxc/http/response/json";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { getContext } from "remix/middleware/async-context";
import { createAction } from "remix/router";

import type { TokenRequest } from "~/app/http/validators/oauth";

import { TokenRequestSchema } from "~/app/http/validators/oauth";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { isAgentId } from "~/app/services/agent-document";
import { redeemAgentCode, renewAgentAccess } from "~/app/services/agent-tokens";
import { readClientCredentials } from "~/app/services/client-credentials";
import { OIDC } from "~/app/services/oidc-provider";
import { spendRateLimit } from "~/app/services/rate-limit";
import routes from "~/routes/web";

/**
 * Headers RFC 6749 §5.1 requires on every token response. Tokens must never be held
 * by a cache, and `Pragma` is there for the HTTP/1.0 intermediaries the RFC names.
 */
const NO_STORE_HEADERS = { "Cache-Control": "no-store", Pragma: "no-cache" };

/**
 * The answer a fault in this server earns. RFC 6749 §5.2 reserves `400` for the six
 * codes it lists, every one of them the client's to fix, so a fault here carries the
 * `500` a client retries on and the `server_error` code of §4.1.2.1.
 */
function serverError(): Response {
	return internalServerError(
		{ error: "server_error", error_description: "An unexpected error occurred." },
		{ headers: NO_STORE_HEADERS },
	);
}

/**
 * Turns an engine failure into the OAuth error envelope its `error` code names: a protocol
 * error is the client's to fix and answers `400` with the code RFC 6749 §5.2 defines for it,
 * and a fault here answers the `500` a client retries on, keeping a still-good grant alive.
 */
function tokenError(error: unknown): Response {
	let ctx = getContext();

	if (error instanceof OIDC.InternalServerError) {
		ctx.log.fail(error);
		return serverError();
	}

	if (error instanceof OIDC.Error) {
		ctx.log.set({ oidc: { error: error.code } });
		return badRequest(
			{ error: error.code, error_description: error.description },
			{ headers: NO_STORE_HEADERS },
		);
	}

	ctx.log.fail(error);

	return serverError();
}

/** Answers an AI tool, which is known by its document's address and holds no secret. */
async function agentTokens(
	body: Exclude<TokenRequest, { grant_type: "client_credentials" }>,
	agentId: string,
): Promise<Response> {
	let ctx = getContext();
	ctx.log.set({ agent: { id: agentId } });

	let tokens =
		body.grant_type === "authorization_code"
			? await redeemAgentCode(ctx.models, {
					agentId,
					code: body.code,
					redirectUri: body.redirect_uri,
					codeVerifier: body.code_verifier,
					resource: body.resource,
				})
			: await renewAgentAccess(ctx.models, {
					agentId,
					refreshToken: body.refresh_token,
					resource: body.resource,
				});

	if (isFailure(tokens)) {
		let { code, message, stopped } = tokens.error;
		ctx.log.set({ oidc: { error: code } });
		if (stopped) {
			ctx.log.warn("agent.refresh_token_reused");
			ctx.audit.system("ai_tool.stopped", {
				subjectId: stopped.subject_id,
				clientId: stopped.client_id,
				details: { tool: stopped.agent_name },
			});
		}
		return badRequest({ error: code, error_description: message }, { headers: NO_STORE_HEADERS });
	}

	ctx.log.note("agent.token_issued");
	return ok(tokens.data, { headers: NO_STORE_HEADERS });
}

/**
 * POST /oauth/token — runs one of the three supported grants, answering a refresh or
 * client-credentials request that presents no client credentials `401`. Client-credentials
 * budgets are spent per client, the rest per address, all a code exchange is sure to offer.
 */
export default createAction(routes.oauth.token, async (ctx) => {
	let result = await validate(ctx.formData, TokenRequestSchema);
	if (isFailure(result)) {
		ctx.log.set({ oidc: { error: "invalid_request" } });
		return badRequest(
			{ error: "invalid_request", error_description: "Invalid request body" },
			{ headers: NO_STORE_HEADERS },
		);
	}

	let body = result.data;
	let credentials = readClientCredentials(ctx.request.headers, body);

	ctx.log.set({ oidc: { grant_type: body.grant_type } });

	let limited = await spendRateLimit(
		ctx.limiters.token,
		body.grant_type === "client_credentials" && credentials
			? credentials.clientId
			: addressKey(ctx.ip),
	);
	if (limited) return limited;

	let agentId = body.client_id;
	if (!credentials && isAgentId(agentId) && body.grant_type !== "client_credentials") {
		return await agentTokens(body, agentId);
	}

	let oidc = createOidcProvider(ctx.models);

	try {
		if (body.grant_type === "authorization_code") {
			let tokens = await oidc.token({
				type: "authorization_code",
				code: body.code,
				codeVerifier: body.code_verifier,
				redirectUri: body.redirect_uri,
				clientId: credentials?.clientId,
				clientSecret: credentials?.clientSecret,
			});

			ctx.log.note("oidc.token.issued");
			return ok(tokens, { headers: NO_STORE_HEADERS });
		}

		if (!credentials) {
			ctx.log.set({ oidc: { error: "invalid_client" } });
			return unauthorized(
				{
					error: "invalid_client",
					error_description: "Missing or invalid client credentials",
				},
				{ headers: { ...NO_STORE_HEADERS, "WWW-Authenticate": "Basic" } },
			);
		}

		if (body.grant_type === "refresh_token") {
			let tokens = await oidc.token({
				type: "refresh_token",
				refreshToken: body.refresh_token,
				...credentials,
			});

			ctx.log.set({ client: { id: credentials.clientId } });
			ctx.log.note("oidc.token.issued");
			return ok(tokens, { headers: NO_STORE_HEADERS });
		}

		let tokens = await oidc.token({
			type: "client_credentials",
			resource: body.resource,
			...credentials,
		});

		ctx.log.set({ client: { id: credentials.clientId } });
		ctx.log.note("oidc.token.issued");
		return ok(tokens, { headers: NO_STORE_HEADERS });
	} catch (error) {
		return tokenError(error);
	}
});
