/**
 * Authorization codes given to AI tools, kept in KV until they are redeemed or ten minutes pass.
 * Each holds everything the person agreed to, so nothing the tool sends later can widen it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { randomToken } from "@sdxc/crypto";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { env } from "cloudflare:workers";
import * as s from "remix/data-schema";

import { AGENT_SCOPES } from "~/config/agents";
import { AUTHZ_CODE_TTL } from "~/config/oidc";

/** Apart from the codes apps get, so neither kind is ever read as the other. */
const KEY_PREFIX = "agent-code:";

const AGENT_CODE_SCHEMA = s.object({
	agentId: s.string(),
	agentName: s.string(),
	subjectId: s.string(),
	clientId: s.string(),
	/** The app's MCP address, which becomes the token's audience. */
	resource: s.string(),
	redirectUri: s.string(),
	codeChallenge: s.string(),
	access: s.enum_(AGENT_SCOPES),
	/** Whether the tool asked to renew its access. */
	offline: s.boolean(),
});

/** What a person agreed to, as the code carries it to the token endpoint. */
export type AgentCode = s.InferOutput<typeof AGENT_CODE_SCHEMA>;

/** Stores what was agreed and returns the code that stands for it. */
export async function storeAgentCode(data: AgentCode): Promise<string> {
	let code = randomToken();
	await env.KV.put(`${KEY_PREFIX}${code}`, JSON.stringify(data), {
		expirationTtl: AUTHZ_CODE_TTL / 1000,
	});
	return code;
}

/** Spends a code: it is deleted before its data is returned. `null` when it is spent or unknown. */
export async function takeAgentCode(code: string): Promise<AgentCode | null> {
	let stored = await env.KV.get(`${KEY_PREFIX}${code}`);
	if (!stored) return null;
	await env.KV.delete(`${KEY_PREFIX}${code}`);

	let parsed = await validate(JSON.parse(stored) as Record<string, unknown>, AGENT_CODE_SCHEMA);
	return isFailure(parsed) ? null : parsed.data;
}
