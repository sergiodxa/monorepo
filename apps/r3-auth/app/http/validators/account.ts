/**
 * Schemas for the three forms the account area posts: the profile update, and the
 * intent-discriminated submissions of the sessions and grants pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

import { usernameSchema } from "~/app/http/validators/username";
import { PASSKEY_NAME_MAX_LENGTH } from "~/app/services/passkeys";
import { isLocale, isTimeZone } from "~/app/services/regional-preferences";
import { isProviderId } from "~/config/providers";

/**
 * The profile form: two required names, and a language and time zone picked from their lists. A
 * field left out of the form keeps what is stored.
 *
 * @param currentUsername - The name the account has, accepted unchanged.
 */
export function updateProfileSchema(currentUsername: string) {
	return s.object({
		displayName: s.string().pipe(checks.minLength(1)),
		username: usernameSchema(currentUsername),
		locale: s.optional(s.string().refine((value) => isLocale(value), "Unknown locale")),
		timezone: s.optional(s.string().refine((value) => isTimeZone(value), "Unknown time zone")),
	});
}

/** A validated profile update. */
export type UpdateProfile = s.InferOutput<ReturnType<typeof updateProfileSchema>>;

/**
 * Each discriminator passes its type argument explicitly to keep `literal` narrowed to
 * that value; left implicit, the inferred `"revoke"` widens to `string` and the parsed
 * union stops discriminating, leaving every branch holding every field.
 */
export const SessionsIntentSchema = s.variant("intent", {
	revoke: s.object({
		intent: s.literal<"revoke">("revoke"),
		/** The session row's id doubles as that session's refresh token, staying out of logs. */
		sessionId: s.string().pipe(checks.minLength(1)),
	}),
	"revoke-all": s.object({ intent: s.literal<"revoke-all">("revoke-all") }),
});

/** A validated sessions-page submission. */
export type SessionsIntent = s.InferOutput<typeof SessionsIntentSchema>;

/** What the connections page's single `POST` route was asked to do. */
export const ConnectionsIntentSchema = s.variant("intent", {
	connect: s.object({
		intent: s.literal<"connect">("connect"),
		provider: s.string().refine(isProviderId, "Unknown provider"),
	}),
	disconnect: s.object({
		intent: s.literal<"disconnect">("disconnect"),
		connectionId: s.string().pipe(checks.minLength(1)),
	}),
});

/** A validated connections-page submission. */
export type ConnectionsIntent = s.InferOutput<typeof ConnectionsIntentSchema>;

/** What the support page's single `POST` route was asked to do, always about one request. */
export const SupportIntentSchema = s.object({
	intent: s.enum_(["allow", "decline", "end"] as const),
	requestId: s.string().pipe(checks.minLength(1)),
});

/** A validated support-page submission. */
export type SupportIntent = s.InferOutput<typeof SupportIntentSchema>;

/** What the grants page's single `POST` route was asked to do. */
export const GrantsIntentSchema = s.variant("intent", {
	revoke: s.object({
		intent: s.literal<"revoke">("revoke"),
		clientId: s.string().pipe(checks.minLength(1)),
	}),
	"disconnect-agent": s.object({
		intent: s.literal<"disconnect-agent">("disconnect-agent"),
		connectionId: s.string().pipe(checks.minLength(1)),
	}),
});

/** A validated grants-page submission. */
export type GrantsIntent = s.InferOutput<typeof GrantsIntentSchema>;

/**
 * What the passkeys page's single `POST` route was asked to do: enrol the credential the
 * browser created, rename a passkey to a trimmed, bounded name, or remove one.
 */
export const PasskeysIntentSchema = s.variant("intent", {
	enrol: s.object({
		intent: s.literal<"enrol">("enrol"),
		credential: s.string().pipe(checks.minLength(1)),
	}),
	rename: s.object({
		intent: s.literal<"rename">("rename"),
		passkeyId: s.string().pipe(checks.minLength(1)),
		name: s
			.string()
			.transform((value) => value.trim())
			.pipe(checks.minLength(1), checks.maxLength(PASSKEY_NAME_MAX_LENGTH)),
	}),
	remove: s.object({
		intent: s.literal<"remove">("remove"),
		passkeyId: s.string().pipe(checks.minLength(1)),
	}),
});

/** A validated passkeys-page submission. */
export type PasskeysIntent = s.InferOutput<typeof PasskeysIntentSchema>;

/** The delete page's button that stops a plan from renewing. */
export const CancelPlanSchema = s.object({
	intent: s.literal<"cancel-plan">("cancel-plan"),
	planId: s.string().pipe(checks.minLength(1)),
});
