/**
 * Schemas for every form and query string the admin area accepts: the client and
 * subject editors, the `intent` variants each page's single POST route discriminates
 * on, and the page number the two listings read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

import { usernameSchema } from "~/app/http/validators/username";
import { CLIENT_SECRET_NAME_MAX_LENGTH } from "~/app/models/client-secrets";
import { normalizeResource } from "~/app/services/resource-uri";
import { SIGN_IN_MAX_AGES } from "~/app/services/sign-in-age";
import { SUPPORT_REASON_MAX_LENGTH } from "~/config/support";

/** Longest description a client may carry, matching what the detail page can show. */
const DESCRIPTION_MAX_LENGTH = 280;

/**
 * An empty text input posts `""`. For an optional field that is how an administrator
 * clears the value, so it normalizes to `null` here, staying clear of both a
 * validation error and storage as an empty string.
 */
function optionalUrl() {
	return s.optional(
		s.union([s.literal<"">(""), s.string().pipe(checks.url())]).transform((value) => {
			return value === "" || value === undefined ? null : value;
		}),
	);
}

/**
 * A checkbox as a form posts it: present with a value when ticked, absent otherwise.
 *
 * The browser sends nothing at all for an unticked box, so this treats that absence
 * as the signal for `false`.
 */
function checkbox() {
	return s.optional(s.string()).transform((value) => value === "on");
}

/**
 * The `*_required` columns store `text`, so a round trip through this
 * form has to land back on the exact strings `"true"` / `"false"`, or a
 * requirement an administrator ticked silently stops applying.
 */
function textBooleanCheckbox() {
	return s.optional(s.string()).transform((value) => (value === "on" ? "true" : "false"));
}

/**
 * One or more full addresses, read from inputs repeating one name. Each refusal names the
 * position of its address, so the form can mark that input alone.
 */
function addressList() {
	return s
		.array(s.string().pipe(checks.url()))
		.refine((addresses) => addresses.length > 0, "Expected at least one address");
}

/** One of the limits the form offers, in seconds; its empty choice means no limit. */
function signInMaxAge() {
	return s
		.optional(s.string())
		.refine(
			(value) => !value || SIGN_IN_MAX_AGES.includes(Number(value)),
			"Expected one of the offered limits",
		)
		.transform((value) => (value ? Number(value) : null));
}

/** A page people open from a link, so only a web address passes, whatever else is a valid URL. */
function optionalWebsite() {
	return optionalUrl().refine(
		(value) => !value || /^https?:$/.test(URL.parse(value)?.protocol ?? ""),
		"Expected a web address",
	);
}

/** Fields shared by registering a client and editing one. */
const CLIENT_FIELDS = {
	name: s.string().pipe(checks.minLength(1)),
	description: s.optional(
		s
			.string()
			.pipe(checks.maxLength(DESCRIPTION_MAX_LENGTH))
			.transform((value) => {
				return value === "" ? null : value;
			}),
	),
	logoUrl: optionalUrl(),
	websiteUrl: optionalWebsite(),
	redirectUri: addressList(),
	logoutUri: addressList(),
	secondFactorRequired: textBooleanCheckbox(),
	signInMaxAge: signInMaxAge(),
};

/** A new client registration, as the create form posts it. */
export const CreateClientSchema = s.object(CLIENT_FIELDS);

/** A validated client registration. */
export type CreateClientForm = s.InferOutput<typeof CreateClientSchema>;

/** A client edit, as the edit form posts it. */
export const UpdateClientSchema = s.object({
	...CLIENT_FIELDS,
	securityEventsUri: optionalUrl(),
	backchannelLogoutUri: optionalUrl(),
	backchannelLogoutSessionRequired: textBooleanCheckbox(),
	frontchannelLogoutUri: optionalUrl(),
	frontchannelLogoutSessionRequired: textBooleanCheckbox(),
	supportUri: optionalUrl(),
	resourceUri: s
		.optional(s.string())
		.refine((value) => !value || normalizeResource(value) !== null, "Expected an https address")
		.transform((value) => (value ? normalizeResource(value) : null)),
});

/** A validated client edit. */
export type UpdateClientForm = s.InferOutput<typeof UpdateClientSchema>;

/**
 * A subject edit, as the edit form posts it. The email address is the identity
 * provider's link between a social identity and this account, so this form leaves it
 * untouched.
 *
 * @param currentUsername - The name the account has, accepted unchanged.
 */
export function updateSubjectSchema(currentUsername: string) {
	return s.object({
		displayName: s.string().pipe(checks.minLength(1)),
		username: usernameSchema(currentUsername),
		role: s.enum_(["user", "admin"] as const),
		emailVerified: checkbox(),
	});
}

/** A validated subject edit. */
export type UpdateSubjectForm = s.InferOutput<ReturnType<typeof updateSubjectSchema>>;

/**
 * The client list's only intent, declared as a variant: a post naming any other
 * intent fails validation up front, before it can fall through to a deletion — the
 * failure mode this page guards against.
 */
export const ClientsIntentSchema = s.variant("intent", {
	delete: s.object({
		intent: s.literal<"delete">("delete"),
		clientId: s.string().pipe(checks.minLength(1)),
	}),
});

/** A validated client-list intent. */
export type ClientsIntent = s.InferOutput<typeof ClientsIntentSchema>;

/** The longest label or description a permission may have, so the page that asks stays readable. */
export const CLIENT_SCOPE_TEXT_MAX_LENGTH = 120;

/** A scope name as apps write them (`monitors:write`), without the spaces that separate two. */
const SCOPE_NAME = /^(?!offline_access$)[\w.:/-]{1,64}$/;

/**
 * The client detail page's intents; the client id comes from the URL. A new secret's
 * name is trimmed and bounded, so every row in the list can be told apart.
 */
export const ClientIntentSchema = s.variant("intent", {
	delete: s.object({ intent: s.literal<"delete">("delete") }),
	"create-secret": s.object({
		intent: s.literal<"create-secret">("create-secret"),
		name: s
			.string()
			.transform((value) => value.trim())
			.pipe(checks.minLength(1), checks.maxLength(CLIENT_SECRET_NAME_MAX_LENGTH)),
	}),
	"create-scope": s.object({
		intent: s.literal<"create-scope">("create-scope"),
		name: s
			.string()
			.transform((value) => value.trim())
			.refine((value) => SCOPE_NAME.test(value), "Expected a scope name"),
		label: s
			.string()
			.transform((value) => value.trim())
			.pipe(checks.minLength(1), checks.maxLength(CLIENT_SCOPE_TEXT_MAX_LENGTH)),
		description: s
			.optional(s.string())
			.transform((value) => value?.trim() || null)
			.refine(
				(value) => value === null || value.length <= CLIENT_SCOPE_TEXT_MAX_LENGTH,
				"Expected a shorter description",
			),
		makesChanges: textBooleanCheckbox(),
	}),
	"remove-scope": s.object({
		intent: s.literal<"remove-scope">("remove-scope"),
		scopeId: s.string().pipe(checks.minLength(1)),
	}),
	"revoke-secret": s.object({
		intent: s.literal<"revoke-secret">("revoke-secret"),
		secretId: s.string().pipe(checks.minLength(1)),
	}),
});

/** A validated client detail intent. */
export type ClientIntent = s.InferOutput<typeof ClientIntentSchema>;

/**
 * The subject detail page's three intents.
 *
 * `revoke-session` carries the session's public id, accepted as an opaque value to delete
 * by within the subject the page is about.
 */
export const SubjectIntentSchema = s.variant("intent", {
	delete: s.object({ intent: s.literal<"delete">("delete") }),
	"revoke-session": s.object({
		intent: s.literal<"revoke-session">("revoke-session"),
		sessionId: s.string().pipe(checks.minLength(1)),
	}),
	"revoke-all-sessions": s.object({
		intent: s.literal<"revoke-all-sessions">("revoke-all-sessions"),
	}),
	disconnect: s.object({
		intent: s.literal<"disconnect">("disconnect"),
		connectionId: s.string().pipe(checks.minLength(1)),
	}),
});

/** A validated subject detail intent. */
export type SubjectIntent = s.InferOutput<typeof SubjectIntentSchema>;

/** A request to open one app as a person. The reason is trimmed, since the person reads it. */
export const AskForSupportSchema = s.object({
	clientId: s.string().pipe(checks.minLength(1)),
	reason: s
		.string()
		.transform((value) => value.trim())
		.pipe(checks.minLength(1), checks.maxLength(SUPPORT_REASON_MAX_LENGTH)),
});

/** A validated support request. */
export type AskForSupportForm = s.InferOutput<typeof AskForSupportSchema>;

/** The end of one support request. */
export const EndSupportSchema = s.object({ requestId: s.string().pipe(checks.minLength(1)) });

/** A validated end of a support request. */
export type EndSupportForm = s.InferOutput<typeof EndSupportSchema>;
