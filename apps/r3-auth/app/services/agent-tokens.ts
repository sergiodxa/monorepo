/**
 * What the token endpoint gives an AI tool: an access token for the one app its person chose, and a
 * refresh token that is replaced at every renewal. A tool has no secret, so a code answers only to
 * the PKCE verifier that started it, and a refresh token only to the tool it was given to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Base64Url, sha256, timingSafeEqual } from "@sdxc/crypto";
import { toUnixSeconds } from "@sdxc/dates";
import { toSeconds } from "@sdxc/duration";
import { JWT } from "@sdxc/jwt";
import { failure, success, unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import type { AuthModels } from "~/app/models";
import type { SelectAgentConnection } from "~/database/schema";

import { takeAgentCode } from "~/app/models/agent-codes";
import { currentScope } from "~/app/services/app-scopes";
import { normalizeResource } from "~/app/services/resource-uri";
import { sign } from "~/app/services/signing-keys";
import { AGENT_ISSUER, AGENT_TOKEN_TTL } from "~/config/agents";

/** The answer of the token endpoint (RFC 6749 §5.1). */
export interface AgentTokens {
	access_token: string;
	token_type: "Bearer";
	expires_in: number;
	scope: string;
	refresh_token?: string;
}

/** A refusal with the RFC 6749 §5.2 or RFC 8707 §2 code the tool reads. */
export class AgentTokenError extends Error {
	override readonly name = "AgentTokenError";

	constructor(
		readonly code: "invalid_request" | "invalid_grant" | "invalid_target",
		message: string,
		/** The connection that ended because its refresh token was used twice, if one did. */
		readonly stopped: SelectAgentConnection | null = null,
	) {
		super(message);
	}
}

/** Signs a token one app accepts, naming the person in `sub` and the tool in `client_id`. */
async function accessToken(claims: {
	resource: string;
	subjectId: string;
	agentId: string;
	scope: string;
}): Promise<string> {
	let now = toUnixSeconds(Date.now());
	return await sign(
		new JWT({
			iss: AGENT_ISSUER,
			aud: claims.resource,
			sub: claims.subjectId,
			client_id: claims.agentId,
			scope: claims.scope,
			iat: now,
			exp: now + toSeconds(AGENT_TOKEN_TTL),
			jti: generateUUID(),
		}),
	);
}

/** Whether the `resource` a tool repeated, if it did, is the one it was given access to. */
function targets(requested: string[], resource: string): boolean {
	return requested.every((value) => normalizeResource(value) === resource);
}

/**
 * Redeems a code and records the connection. The code is spent whatever happens next, and the app
 * must still be reached at the address the person agreed to.
 */
export async function redeemAgentCode(
	models: AuthModels,
	input: {
		code: string;
		agentId: string;
		redirectUri: string;
		codeVerifier: string | undefined;
		resource: string[];
	},
): Promise<Result<AgentTokens, AgentTokenError>> {
	if (!input.codeVerifier) return refuse("invalid_request", "Missing code_verifier");

	let agreed = await takeAgentCode(input.code);
	if (!agreed || agreed.agentId !== input.agentId) {
		return refuse("invalid_grant", "The code has expired or is invalid");
	}
	if (agreed.redirectUri !== input.redirectUri) {
		return refuse("invalid_grant", "The redirect_uri is not the one that was asked with");
	}

	let challenge = Base64Url.encode(unwrap(await sha256(input.codeVerifier)));
	if (!timingSafeEqual(challenge, agreed.codeChallenge)) {
		return refuse("invalid_grant", "The code_verifier does not match");
	}
	if (!targets(input.resource, agreed.resource)) {
		return refuse("invalid_target", "The code is for another resource");
	}

	let [app, subject] = await Promise.all([
		models.clients.find(agreed.clientId),
		models.subjects.find(agreed.subjectId),
	]);
	if (!subject || app?.resource_uri !== agreed.resource) {
		return refuse("invalid_grant", "This access is no longer available");
	}

	let now = Date.now();
	let connection = unwrap(
		await models.agentConnections.create({
			subject_id: subject.id,
			client_id: app.id,
			agent_id: agreed.agentId,
			agent_name: agreed.agentName,
			scope: agreed.scope,
			refresh_token_hash: null,
			previous_token_hash: null,
			renewed_at: now,
			expires_at: now + AGENT_TOKEN_TTL,
		}),
	);
	let refreshToken = agreed.offline
		? await models.agentConnections.issueRefreshToken(connection.id)
		: null;

	return success({
		access_token: await accessToken({ ...agreed, subjectId: subject.id }),
		token_type: "Bearer",
		expires_in: toSeconds(AGENT_TOKEN_TTL),
		scope: agreed.scope,
		...(refreshToken && { refresh_token: refreshToken }),
	});
}

/** Renews a tool's access, replacing its refresh token. */
export async function renewAgentAccess(
	models: AuthModels,
	input: { refreshToken: string; agentId: string; resource: string[] },
): Promise<Result<AgentTokens, AgentTokenError>> {
	let renewal = await models.agentConnections.renew(input.refreshToken, input.agentId);
	if (renewal.status !== "renewed") {
		let stopped = renewal.status === "replaced" ? renewal.ended : null;
		return refuse("invalid_grant", "The refresh token has expired or is invalid", stopped);
	}

	let { connection, refreshToken } = renewal;
	let resource = connection.client?.resource_uri;
	if (!resource) return refuse("invalid_grant", "This app no longer takes connections");
	if (!targets(input.resource, resource)) {
		return refuse("invalid_target", "The connection is for another resource");
	}

	let scope = await currentScope(models, connection.client_id, connection.scope);
	if (!scope) return refuse("invalid_grant", "The app no longer offers these permissions");

	return success({
		access_token: await accessToken({
			resource,
			scope,
			subjectId: connection.subject_id,
			agentId: connection.agent_id,
		}),
		token_type: "Bearer",
		expires_in: toSeconds(AGENT_TOKEN_TTL),
		scope,
		refresh_token: refreshToken,
	});
}

function refuse(
	code: AgentTokenError["code"],
	message: string,
	stopped: SelectAgentConnection | null = null,
): Result<never, AgentTokenError> {
	return failure(new AgentTokenError(code, message, stopped));
}
