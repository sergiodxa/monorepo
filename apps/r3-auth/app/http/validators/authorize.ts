/**
 * Schema for the authorization endpoint: the query string of an authorization request, with
 * the scopes and prompts this server understands narrowed out of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

import type { PromptValue } from "~/app/http/middleware/session";
import type { SupportedScope } from "~/config/oidc";

import { supportRequestIn } from "~/app/services/support-hint";
import { MFA_CONTEXT, SCOPES_SUPPORTED } from "~/config/oidc";

/** `prompt` values this server understands; anything else in the list is ignored. */
const PROMPT_VALUES: readonly PromptValue[] = [
	"none",
	"login",
	"consent",
	"select_account",
	"create",
];

/** Shape of the ids this server issues, so a malformed `client_id` never reaches a query. */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A `max_age` in whole seconds; anything else reads as `0`, accepting only a sign-in made right now. */
export function parseMaxAge(value: string): number {
	return /^[0-9]{1,9}$/.test(value) ? Number(value) : 0;
}

/**
 * An authorization request as it arrives on the query string. `scope` keeps what it
 * dropped beside what it granted, so a narrowed request is reportable (RFC 6749 §3.3)
 * rather than silent; a bad `code_challenge_method` reaches the client as its own error.
 */
export const AuthorizeQuerySchema = s.object({
	response_type: s.literal("code"),
	client_id: s.string().refine((value) => UUID_PATTERN.test(value), "Invalid client_id"),
	redirect_uri: s.string().pipe(checks.url()),
	state: s.string(),
	scope: s.optional(s.string()).transform((value) => {
		if (!value) return { granted: ["openid"] as SupportedScope[], ignored: [] as string[] };

		let requested = value.split(" ").filter((scope) => scope.length > 0);
		let supported: readonly string[] = SCOPES_SUPPORTED;

		return {
			granted: requested.filter((scope): scope is SupportedScope => supported.includes(scope)),
			ignored: requested.filter((scope) => !supported.includes(scope)),
		};
	}),
	nonce: s.optional(s.string()),
	response_mode: s.defaulted(s.enum_(["query", "fragment", "form_post"] as const), "query"),
	prompt: s.optional(s.string()).transform((value) => {
		if (!value) return undefined;
		let values = value
			.split(" ")
			.filter((entry): entry is PromptValue => PROMPT_VALUES.includes(entry as PromptValue));
		return values.length > 0 ? values : undefined;
	}),
	provider: s.optional(s.string()),
	/** The support request an app was opened with, which it sends back as it got it. */
	login_hint: s.optional(s.string()).transform((value) => supportRequestIn(value)),
	acr_values: s.optional(s.string()).transform((value) => {
		let values = value?.split(" ").filter((entry) => entry === MFA_CONTEXT) ?? [];
		return values.length > 0 ? values : undefined;
	}),
	max_age: s
		.optional(s.string())
		.transform((value) => (value === undefined ? undefined : parseMaxAge(value))),
	code_challenge: s.optional(s.string()),
	code_challenge_method: s.optional(s.string()),
});

/** A validated authorization request. */
export type AuthorizeQuery = s.InferOutput<typeof AuthorizeQuerySchema>;
