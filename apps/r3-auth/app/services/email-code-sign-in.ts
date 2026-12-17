/**
 * Sign-in by email one-time code: mailing a code bound to the browser that asked for it,
 * checking a typed code against it, and resolving the address to the one subject it
 * belongs to, creating that subject on first use with the address already verified.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Billing } from "@sdxc/billing";
import type { Result } from "@sdxc/result";

import { Hex, randomBytes, randomToken, sha256, timingSafeEqual } from "@sdxc/crypto";
import { currentLog } from "@sdxc/logger";
import { failure, isFailure, success, unwrap } from "@sdxc/result";

import type { EmailCodePurpose, EmailCodeState } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { RegionalPreferences } from "~/app/services/regional-preferences";

import emails from "~/app/emails";
import { getEmailCode, setEmailCode } from "~/app/http/middleware/session";
import { EMAIL_CODE_ATTEMPTS, EMAIL_CODE_TTL } from "~/app/models/email-codes";
import Customer from "~/app/services/customer";
import { toUsername } from "~/app/services/username";

/** Digits in a code: short enough to type from a phone, with the attempt cap doing the rest. */
export const EMAIL_CODE_LENGTH = 6;

/** The largest multiple of a million a 32-bit draw can land under, so every code is equally likely. */
const UNBIASED_CEILING = Math.floor(0x1_00_00_00_00 / 1_000_000) * 1_000_000;

/** Longest username a derived one keeps from the address, before any suffix. */
const USERNAME_BASE_LENGTH = 24;

/** Username used when nothing usable is left of the address's local part. */
export const USERNAME_FALLBACK = "user";

/** Derived usernames tried before giving up, each with a fresh random suffix after the first. */
const USERNAME_ATTEMPTS = 5;

/** The message each purpose mails its code in, so a code always says what it is for. */
const MESSAGES = {
	"sign-in": emails.signInCode,
	"two-step-reset": emails.twoStepResetCode,
	"add-password": emails.passwordCode,
	"connect-provider": emails.connectCode,
	"change-email": emails.changeEmailCode,
} satisfies Record<EmailCodePurpose, unknown>;

/**
 * Why a typed code did not sign anyone in: `invalid` is a wrong code with attempts left,
 * `exhausted` the wrong code that burnt it, `expired` a code past its lifetime, and
 * `missing` no live code for this browser, already spent or never sent here.
 */
export type EmailCodeRefusal = "invalid" | "exhausted" | "expired" | "missing";

/** A refused code, carrying what the page shows: the reason and the attempts left. */
export class EmailCodeError extends Error {
	readonly reason: EmailCodeRefusal;
	readonly attemptsLeft: number;

	/**
	 * @param reason - Why the code was refused.
	 * @param attemptsLeft - Wrong codes still allowed; `0` for every reason but `invalid`.
	 */
	constructor(reason: EmailCodeRefusal, attemptsLeft = 0) {
		super(`Email code ${reason}`);
		this.name = "EmailCodeError";
		this.reason = reason;
		this.attemptsLeft = attemptsLeft;
	}
}

/**
 * The address has no account, and one that left it days ago can still bring it back, so nobody
 * signs up with it yet.
 */
export class HeldAddressError extends Error {
	override name = "HeldAddressError";
}

/** An address as codes and subjects are matched on it: trimmed and lowercased. */
export function normalizeEmailAddress(value: string): string {
	return value.trim().toLowerCase();
}

/** A uniformly random {@link EMAIL_CODE_LENGTH}-digit code, leading zeros kept. */
export function generateEmailCode(): string {
	for (;;) {
		let bytes = randomBytes(4);
		let value = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0);
		if (value < UNBIASED_CEILING) {
			return String(value % 1_000_000).padStart(EMAIL_CODE_LENGTH, "0");
		}
	}
}

/**
 * The stored form of a code: the hex SHA-256 of the browser's nonce and the code together.
 * A million codes are easy to try offline, but not without the 256-bit nonce, which only
 * the requesting browser's server-side session holds.
 */
export async function hashEmailCode(nonce: string, code: string): Promise<string> {
	return Hex.encode(unwrap(await sha256(`${nonce}:${code}`)));
}

/** The stored form of a browser's nonce, which says whose code a row holds. */
async function hashNonce(nonce: string): Promise<string> {
	return Hex.encode(unwrap(await sha256(nonce)));
}

/** Both digests a code is stored under, for {@link EmailCodes} `issue`. */
export async function digestEmailCode(nonce: string, code: string) {
	return { codeHash: await hashEmailCode(nonce, code), nonceHash: await hashNonce(nonce) };
}

/**
 * Mails a fresh code to an address and binds it to this browser. A request the address's
 * budget refuses sends nothing and looks the same to the caller, so the page never says
 * whether an address has an account or was rate-limited.
 *
 * @param address - An address already validated and passed through {@link normalizeEmailAddress}.
 * @param purpose - What the code will prove the inbox for, which also picks the message.
 */
export async function requestEmailCode(
	ctx: AppContext,
	address: string,
	purpose: EmailCodePurpose = "sign-in",
): Promise<void> {
	let nonce = randomToken();
	let code = generateEmailCode();
	let outcome = await ctx.models.emailCodes.issue(
		address,
		await digestEmailCode(nonce, code),
		Date.now(),
	);

	if (outcome === "limited") {
		ctx.log.note("auth.email_code.limited");
		if (getEmailCode(purpose)?.address !== address) setEmailCode({ address, nonce, purpose });
		return;
	}

	setEmailCode({ address, nonce, purpose });

	let queued = await ctx.email.queue(MESSAGES[purpose], {
		to: address,
		props: { code, minutes: EMAIL_CODE_TTL / 60_000 },
	});

	if (isFailure(queued)) {
		ctx.log.warn("auth.email_code.not_queued", { error: queued.error.message });
		return;
	}

	ctx.log.note("auth.email_code.sent");
}

/**
 * Whether the code this browser asked for can still be typed: it was sent, nothing has used it
 * up, and it has not expired. A page that checks first never mails a second code over a good one.
 */
export async function hasLiveEmailCode(
	models: AuthModels,
	address: string,
	purpose: EmailCodePurpose,
	now: number,
): Promise<boolean> {
	let state = getEmailCode(purpose);
	if (state?.address !== address) return false;
	let row = await models.emailCodes.findByAddress(address);
	if (!row?.code_hash || row.expires_at <= now) return false;
	return timingSafeEqual(await hashNonce(state.nonce), row.nonce_hash);
}

/**
 * Checks a typed code against the one this browser is waiting on, and spends it when it
 * matches. Each guess is counted before it is compared, and only the browser that asked for
 * the code can guess at it, so nobody else uses its attempts up.
 *
 * @param state - What this browser's session recorded when it asked for the code.
 * @param now - Epoch milliseconds the expiry is checked against.
 */
export async function verifyEmailCode(
	models: AuthModels,
	state: EmailCodeState,
	code: string,
	now: number,
): Promise<Result<void, EmailCodeError>> {
	let row = await models.emailCodes.findByAddress(state.address);
	if (!row?.code_hash || !timingSafeEqual(await hashNonce(state.nonce), row.nonce_hash)) {
		return failure(new EmailCodeError("missing"));
	}
	if (row.expires_at <= now) return failure(new EmailCodeError("expired"));

	let left = Math.max(0, EMAIL_CODE_ATTEMPTS - row.attempts - 1);
	let wrong = () =>
		failure(left === 0 ? new EmailCodeError("exhausted") : new EmailCodeError("invalid", left));
	if (!(await models.emailCodes.reserveAttempt(row))) return wrong();

	if (!timingSafeEqual(await hashEmailCode(state.nonce, code), row.code_hash)) {
		if (left === 0) await models.emailCodes.spend(row);
		return wrong();
	}

	if (!(await models.emailCodes.spend(row))) return failure(new EmailCodeError("missing"));

	return success(undefined);
}

/**
 * A username derived from an address's local part, cut to a short base so a suffix reads well
 * after it.
 *
 * @param suffix - Appended after a dash to step around a name already taken.
 * @example
 * usernameFromEmail("Jane.Doe+news@example.com"); // "jane-doe-news"
 */
export function usernameFromEmail(address: string, suffix?: string): string {
	let local = address.split("@")[0] ?? "";
	let base = toUsername(local.slice(0, USERNAME_BASE_LENGTH)) || USERNAME_FALLBACK;

	return suffix ? `${base}-${suffix}` : base;
}

/**
 * The subject an address belongs to, created on first use. A match in any letter case is
 * that person, and its address now counts as verified since the code proved the inbox. A
 * new subject gets a unique username and a billing customer that never blocks sign-in.
 *
 * @param address - An address already passed through {@link normalizeEmailAddress}.
 * @param preferences - What a new subject starts preferring; an existing one keeps its own.
 * @returns The subject's id and whether it is new, with a name taken from its address, or a failure when the address is held or no unique username could be stored.
 */
export async function resolveEmailSubject(
	models: AuthModels,
	billing: Billing,
	address: string,
	preferences: RegionalPreferences,
): Promise<Result<{ id: string; unnamed: boolean }, Error>> {
	let log = currentLog();
	let existing = await models.subjects.findByEmailIgnoringCase(address);

	if (existing) {
		if (existing.email_verified_at === null) {
			unwrap(await models.subjects.update(existing.id, { email_verified_at: Date.now() }));
			log?.note("auth.email_code.address_verified");
		}
		return success({ id: existing.id, unnamed: false });
	}

	if (await models.emailChanges.findHolding(address, Date.now())) {
		log?.note("auth.email_code.address_held");
		return failure(new HeldAddressError("The address can still go back to its account"));
	}

	for (let attempt = 0; attempt < USERNAME_ATTEMPTS; attempt++) {
		let suffix = attempt === 0 ? undefined : Hex.encode(randomBytes(2));
		let username = usernameFromEmail(address, suffix);
		if (await models.subjects.usernameTaken(username)) continue;

		let created = await models.subjects.create({
			email_address: address,
			display_name: username,
			username,
			avatar: "",
			email_verified_at: Date.now(),
			...preferences,
		});
		if (isFailure(created)) {
			let raced = await models.subjects.findByEmailIgnoringCase(address);
			if (raced) return success({ id: raced.id, unnamed: false });
			continue;
		}

		let customer = await Customer.findOrCreateByEmail(billing, created.data);
		if (isFailure(customer)) {
			log?.warn("auth.email_code.customer_create_failed", {
				subject_id: created.data.id,
				code: customer.error.code,
				provider_code: customer.error.providerCode,
			});
		}

		log?.set({ subject: { id: created.data.id } });
		log?.note("auth.email_code.subject_created");
		return success({ id: created.data.id, unnamed: true });
	}

	return failure(new Error("No unique username could be derived for the address"));
}
