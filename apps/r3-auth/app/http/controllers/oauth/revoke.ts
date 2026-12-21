/**
 * The token revocation endpoint (RFC 7009). Authenticates the client, then deletes the
 * session a refresh token names. Access tokens are self-contained JWTs that expire on
 * their own, so a hint naming one succeeds with storage untouched.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { badRequest, unauthorized } from "@sdxc/http/response/json";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { TokenIntrospectionSchema } from "~/app/http/validators/oauth";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { isAgentId } from "~/app/services/agent-document";
import { credentialsFromHeader } from "~/app/services/client-credentials";
import { OIDC } from "~/app/services/oidc-provider";
import { spendRateLimit } from "~/app/services/rate-limit";
import routes from "~/routes/web";

/** Ends the connection an AI tool's refresh token belongs to, which the tool holds no secret for. */
async function revokeAgent(ctx: AppContext, agentId: string): Promise<Response> {
	ctx.log.set({ agent: { id: agentId } });

	let limited = await spendRateLimit(ctx.limiters.revoke, addressKey(ctx.ip));
	if (limited) return limited;

	let result = await validate(ctx.formData, TokenIntrospectionSchema);
	if (isFailure(result)) {
		return badRequest({ error: "invalid_request", error_description: "Invalid request body" });
	}

	let ended = await ctx.models.agentConnections.takeByRefreshToken(result.data.token, agentId);
	ctx.log.note("agent.revoked", { ended: ended ? 1 : 0 });
	if (ended) {
		ctx.audit.system("ai_tool.left", {
			subjectId: ended.subject_id,
			clientId: ended.client_id,
			details: { tool: ended.agent_name },
		});
	}
	return new Response(null, { status: 200 });
}

/** POST /oauth/revoke — invalidates a refresh token the calling client owns. */
export default createAction(routes.oauth.revoke, async (ctx) => {
	let credentials = credentialsFromHeader(ctx.request.headers);
	let agentId = ctx.formData.get("client_id");
	if (!credentials && typeof agentId === "string" && isAgentId(agentId)) {
		return await revokeAgent(ctx, agentId);
	}
	if (!credentials) {
		ctx.log.set({ oidc: { error: "invalid_client" } });
		return unauthorized(
			{ error: "invalid_client", error_description: "Missing or invalid client credentials" },
			{ headers: { "WWW-Authenticate": "Basic" } },
		);
	}

	ctx.log.set({ client: { id: credentials.clientId } });

	let limited = await spendRateLimit(ctx.limiters.revoke, credentials.clientId);
	if (limited) return limited;

	let result = await validate(ctx.formData, TokenIntrospectionSchema);
	if (isFailure(result)) {
		ctx.log.set({ oidc: { error: "invalid_request" } });
		return badRequest({ error: "invalid_request", error_description: "Invalid request body" });
	}

	let body = result.data;

	if (body.token_type_hint === "access_token") {
		ctx.log.note("oidc.revoke.access_token_noop");
		return new Response(null, { status: 200 });
	}

	try {
		await createOidcProvider(ctx.models).revoke({
			clientId: credentials.clientId,
			clientSecret: credentials.clientSecret,
			token: body.token,
			tokenTypeHint: body.token_type_hint ?? "refresh_token",
		});

		ctx.log.note("oidc.revoke.revoked");
	} catch (error) {
		if (error instanceof OIDC.Error) {
			ctx.log.set({ oidc: { error: error.code } });
		} else {
			ctx.log.fail(error);
		}
	}

	return new Response(null, { status: 200 });
});
