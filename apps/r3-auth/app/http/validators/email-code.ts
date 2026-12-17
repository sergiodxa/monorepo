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

import { EMAIL_CODE_LENGTH, normalizeEmailAddress } from "~/app/services/email-code-sign-in";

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
	code: s
		.string()
		.transform((value) => value.replace(/[\s-]/g, ""))
		.refine((value) => CODE_PATTERN.test(value), "Invalid code"),
});

/** Longest typed code accepted here, so a paste stays bounded before its digits are checked. */
const TYPED_CODE_MAX_LENGTH = 64;

/** The two forms of a page that mails a code and then checks it. */
export const MailedCodeSchema = s.variant("intent", {
	send: s.object({ intent: s.literal<"send">("send") }),
	verify: s.object({
		intent: s.literal<"verify">("verify"),
		code: s.string().pipe(checks.minLength(1), checks.maxLength(TYPED_CODE_MAX_LENGTH)),
	}),
});
