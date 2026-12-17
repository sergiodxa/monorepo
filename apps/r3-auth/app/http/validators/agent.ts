/**
 * What an AI tool sends to the authorization endpoint once it and its return address are known, and
 * what the person answers on the page that asks them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

/**
 * An authorization request from a tool. Unlike an app's, it needs an S256 challenge, since nothing
 * else ties the code to the tool that asked. Scopes this server does not know are ignored.
 */
export const AgentQuerySchema = s.object({
	response_type: s.literal("code"),
	state: s.optional(s.string()),
	resource: s.optional(s.string()),
	code_challenge: s.string().pipe(checks.minLength(43), checks.maxLength(128)),
	code_challenge_method: s.literal("S256"),
	scope: s.optional(s.string()).transform((value) => value?.split(" ") ?? []),
	prompt: s.optional(s.string()).transform((value) => value?.split(" ") ?? []),
});

/** The person's answer. `request` ties it to the page they read. */
export const AgentAnswerSchema = s.object({
	request: s.string().pipe(checks.minLength(1)),
	intent: s.enum_(["allow", "deny"] as const),
	change: s.optional(s.string()).transform((value) => value !== undefined),
});
