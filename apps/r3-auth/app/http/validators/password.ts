/**
 * Schemas for the password-recovery endpoints: the address a reset is asked for, the
 * token a reset link carries, the new password posted back, and the shape of the record
 * a pending reset is stored as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Schema } from "remix/data-schema";

import { parseEmailAddress } from "@sdxc/email-address";
import { isFailure, isSuccess } from "@sdxc/result";
import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

import { normalizeEmailAddress } from "~/app/services/email-code-sign-in";

/**
 * Longest token accepted before anything hashes it. The tokens this server issues are a
 * fixed length; the bound exists so the validator rejects a megabyte of query string
 * before it reaches the hash step.
 */
const MAXIMUM_TOKEN_LENGTH = 128;

/**
 * An email address, answered in its canonical form: the local part lowercased and the
 * domain ASCII-encoded, the form a recovery request is looked up and rate-limited by, so
 * re-casing an address neither misses its account nor buys another mail.
 */
function canonicalEmailAddress(): Schema<unknown, string> {
	return s.createSchema(function validate(value, context) {
		if (typeof value !== "string") return s.fail("Expected string", context.path);

		let parsed = parseEmailAddress(value);
		if (isFailure(parsed)) return s.fail("Invalid email", context.path);

		return { value: parsed.data.canonical };
	});
}

/**
 * The "forgot my password" form.
 *
 * Only the address is asked for and validated here for shape; whether it belongs to a
 * subject is checked afterward, so the endpoint's answer stays the same either way.
 */
export const ForgotPasswordSchema = s.object({
	email: canonicalEmailAddress(),
});

/** A validated reset request. */
export type ForgotPassword = s.InferOutput<typeof ForgotPasswordSchema>;

/** The password step: the address is the one carried from the first step, matched lowercased. */
export const PasswordSignInSchema = s.object({
	email: s
		.string()
		.refine((value) => isSuccess(parseEmailAddress(value.trim())), "Invalid email")
		.transform(normalizeEmailAddress),
	password: s.string().pipe(checks.minLength(1)),
});

/** A password chosen on the offer after a sign-in; the policy decides whether it is accepted. */
export const PasswordOfferSchema = s.object({ password: s.string().pipe(checks.minLength(1)) });

/** The change made from the account area: the password in use, and the one to replace it with. */
export const ChangePasswordSchema = s.object({
	currentPassword: s.string().pipe(checks.minLength(1)),
	password: s.string().pipe(checks.minLength(1)),
});

/** The `token` a reset link carries on the query string. */
export const ResetTokenQuerySchema = s.object({
	token: s.string().pipe(checks.minLength(1), checks.maxLength(MAXIMUM_TOKEN_LENGTH)),
});

/** A validated reset link. */
export type ResetTokenQuery = s.InferOutput<typeof ResetTokenQuerySchema>;

/**
 * The new-password form.
 *
 * The token stays out of the `POST` URL's `Referer` trail as a hidden field;
 * the controller matches the two password fields and runs the password policy.
 */
export const ResetPasswordSchema = s.object({
	token: s.string().pipe(checks.minLength(1), checks.maxLength(MAXIMUM_TOKEN_LENGTH)),
	password: s.string().pipe(checks.minLength(1)),
	passwordConfirmation: s.string().pipe(checks.minLength(1)),
});

/** A validated new-password submission. */
export type ResetPassword = s.InferOutput<typeof ResetPasswordSchema>;

/**
 * The record a pending reset is stored as.
 *
 * Read and validated fresh from the key-value store, so a shape-drifted record reads
 * as "no such token," keeping the reset scoped to a `subject_id` that actually parsed.
 */
export const PasswordResetRecordSchema = s.object({
	subject_id: s.string().pipe(checks.minLength(1)),
});

/** A validated pending-reset record. */
export type PasswordResetRecord = s.InferOutput<typeof PasswordResetRecordSchema>;
