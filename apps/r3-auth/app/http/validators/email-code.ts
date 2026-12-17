/**
 * Schemas for sign-in by email code: the address a code is requested for, and the code
 * typed back. Both normalize what a person or a phone's autofill tends to add, so a
 * stray space or a lowercase-only difference never fails a real attempt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseEmailAddress } from "@sdxc/email-address";
import { isSuccess } from "@sdxc/result";
import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

import { enteredCode } from "~/app/http/validators/entered-code";
import { EMAIL_CODE_LENGTH, normalizeEmailAddress } from "~/app/services/email-code-sign-in";

/** Longest address anything reads, the limit mail itself sets. */
const EMAIL_MAX_LENGTH = 254;

/** A code as typed: exactly the code's digits once spaces and dashes are taken out. */
const CODE_PATTERN = new RegExp(`^[0-9]{${EMAIL_CODE_LENGTH}}$`);

/**
 * The address someone signs in with, trimmed and lowercased as accounts and codes are
 * matched on it. `method=code` skips the password step for an account that has one.
 */
export const EmailCodeRequestSchema = s.object({
	email: s
		.string()
		.refine((value) => isSuccess(parseEmailAddress(value.trim())), "Invalid email")
		.transform(normalizeEmailAddress),
	method: s.optional(s.string()),
});

/** The code typed back, with the spaces and dashes a person may group its digits with removed. */
export const EmailCodeVerifySchema = s.object({
	code: enteredCode()
		.transform((value) => value.replace(/[\s-]/g, ""))
		.refine((value) => CODE_PATTERN.test(value), "Invalid code"),
});

/** The two forms of a page that mails a code and then checks it. */
export const MailedCodeSchema = s.variant("intent", {
	send: s.object({ intent: s.literal<"send">("send") }),
	verify: s.object({
		intent: s.literal<"verify">("verify"),
		code: enteredCode(),
	}),
});

/** The forms of a page that asks for an address, mails a code to it and checks the code. */
export const ProveAddressSchema = s.variant("intent", {
	send: s.object({
		intent: s.literal<"send">("send"),
		email: s.string().pipe(checks.maxLength(EMAIL_MAX_LENGTH)),
	}),
	verify: s.object({ intent: s.literal<"verify">("verify"), code: enteredCode() }),
	restart: s.object({ intent: s.literal<"restart">("restart") }),
});

/** The forms of the page for the account's backup address. */
export const BackupEmailSchema = s.variant("intent", {
	send: s.object({
		intent: s.literal<"send">("send"),
		email: s.string().pipe(checks.maxLength(EMAIL_MAX_LENGTH)),
	}),
	verify: s.object({ intent: s.literal<"verify">("verify"), code: enteredCode() }),
	restart: s.object({ intent: s.literal<"restart">("restart") }),
	remove: s.object({ intent: s.literal<"remove">("remove") }),
	stop: s.object({ intent: s.literal<"stop">("stop") }),
});

/** The parts of a recovery's stop link, read from its address and posted back by its button. */
export const RecoveryStopSchema = s.object({
	backup: s.string().pipe(checks.minLength(1), checks.maxLength(64)),
	token: s.string().pipe(checks.minLength(1), checks.maxLength(128)),
});

/** The parts of an undo link, read from its address and posted back by its button. */
export const EmailUndoSchema = s.object({
	change: s.string().pipe(checks.minLength(1), checks.maxLength(64)),
	token: s.string().pipe(checks.minLength(1), checks.maxLength(128)),
});
