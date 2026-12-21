/**
 * Two-step sign-in: setting up an authenticator app, checking its codes, and the recovery
 * codes that stand in for it. One setup covers a person across every app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SvgPath } from "@sdxc/qr";
import type { Result } from "@sdxc/result";

import { Base32, randomBytes, totp } from "@sdxc/crypto";
import { toMs } from "@sdxc/duration";
import { QR } from "@sdxc/qr";
import { failure, isFailure, success, unwrap } from "@sdxc/result";

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";

import emails from "~/app/emails";
import {
	getShownRecoveryCodes,
	getTwoStepSetup,
	setShownRecoveryCodes,
	setTwoStepSetup,
	unsetTwoStepSetup,
} from "~/app/http/middleware/session";
import { digestRecoveryCode, openFor, sealFor } from "~/app/services/two-step-keys";

/** Digits in an authenticator code. */
export const TWO_STEP_CODE_LENGTH = 6;

/** Recovery codes issued at a time. */
export const RECOVERY_CODE_COUNT = 10;

/** Characters in a recovery code, shown in two halves. Fifty random bits. */
const RECOVERY_CODE_LENGTH = 10;

/** The name an authenticator app lists this account under. */
const AUTHENTICATOR_ISSUER = "Auth";

/** Length of a code's time step, as authenticator apps assume. */
const STEP_MS = 30_000;

/** Steps tried around the current one, for a phone whose clock is slightly off. */
const STEP_DRIFT = [-1, 0, 1] as const;

/** How long a setup someone started keeps its QR code. */
const SETUP_TTL = toMs("1 hour");

/** How long new recovery codes stay readable for someone who has not confirmed saving them. */
const SHOWN_CODES_TTL = toMs("15 minutes");

/**
 * Why a code was refused: `invalid` is a wrong or already used one, `locked` means too many
 * wrong ones came before it, and `missing` means there is nothing to check it against.
 */
export type TwoStepRefusal = "invalid" | "locked" | "missing";

/** A refused code, and when a locked account can try again. */
export class TwoStepError extends Error {
	readonly reason: TwoStepRefusal;
	readonly lockedUntil: number | null;

	/**
	 * @param reason - Why the code was refused.
	 * @param lockedUntil - Epoch milliseconds the lock ends at; `null` unless `locked`.
	 */
	constructor(reason: TwoStepRefusal, lockedUntil: number | null = null) {
		super(`Two-step code ${reason}`);
		this.name = "TwoStepError";
		this.reason = reason;
		this.lockedUntil = lockedUntil;
	}
}

/** What the setup page shows: the QR code, and the key for an app that cannot scan it. */
export interface TwoStepSetup {
	qr: SvgPath;
	/** The key in groups of four, the way it is easiest to type. */
	key: string;
	/** Opens the authenticator app on this device with the account filled in. */
	uri: string;
}

/**
 * The step a code belongs to, among the few around now, or `null` when it belongs to none.
 * Every step is checked whatever matched, so the answer takes the same time.
 */
async function matchStep(secret: string, code: string, now: number): Promise<number | null> {
	let current = Math.floor(now / STEP_MS);
	let matched: number | null = null;
	for (let drift of STEP_DRIFT) {
		let step = current + drift;
		if (unwrap(await totp.verify(secret, code, { at: step * STEP_MS, window: 0 }))) matched = step;
	}
	return matched;
}

/**
 * The setup this browser has in progress for a subject, started when there is none. Reloading
 * the page shows the same QR code, so one already scanned keeps working.
 */
export async function getOrStartSetup(
	subject: { id: string; email_address: string },
	now: number,
): Promise<TwoStepSetup> {
	let secret = (await readSetupSecret(subject.id, now)) ?? (await startSetup(subject.id, now));

	let uri = totp.uri(secret, { issuer: AUTHENTICATOR_ISSUER, account: subject.email_address });
	return {
		qr: unwrap(QR.encode(uri)).toSVGPath(),
		key: secret.replace(/.{4}(?=.)/g, "$& "),
		uri,
	};
}

/**
 * Starts a setup with a secret of its own, replacing any in progress.
 *
 * @param replaces - Pass `true` only once the person proved their current authenticator.
 */
export async function startSetup(
	subjectId: string,
	now: number,
	replaces = false,
): Promise<string> {
	let secret = totp.generateSecret();
	setTwoStepSetup({ subjectId, sealed: await sealFor(subjectId, secret), issuedAt: now, replaces });
	return secret;
}

/**
 * Whether this subject may set an authenticator up in this browser: they have none, or they
 * just proved the one they are replacing.
 */
export async function canSetUp(
	models: AuthModels,
	subjectId: string,
	now: number,
): Promise<boolean> {
	let setup = getTwoStepSetup();
	let replacing = setup?.subjectId === subjectId && setup.replaces;
	if (replacing && (await readSetupSecret(subjectId, now))) return true;
	return (await models.authenticators.findBySubject(subjectId)) === null;
}

/** The secret of the setup in progress for a subject, or `null` when there is none or it is old. */
async function readSetupSecret(subjectId: string, now: number): Promise<string | null> {
	let setup = getTwoStepSetup();
	if (!setup || setup.subjectId !== subjectId || now - setup.issuedAt > SETUP_TTL) return null;
	return await openFor(subjectId, setup.sealed);
}

/**
 * Turns two-step sign-in on once a code proves the app holds the secret, issues the recovery
 * codes, and mails the subject about it.
 */
export async function confirmSetup(
	ctx: AppContext,
	subject: { id: string; email_address: string },
	code: string,
): Promise<Result<void, TwoStepError>> {
	let now = Date.now();
	let secret = await readSetupSecret(subject.id, now);
	if (!secret || !(await canSetUp(ctx.models, subject.id, now))) {
		return failure(new TwoStepError("missing"));
	}

	let step = await matchStep(secret, code, now);
	if (step === null) return failure(new TwoStepError("invalid"));

	await ctx.models.authenticators.enrol(subject.id, await sealFor(subject.id, secret), step, now);
	unsetTwoStepSetup();
	await ctx.models.twoStepResets.removeBySubject(subject.id);
	await issueRecoveryCodes(ctx.models, subject.id, now);
	await notifyTwoStep(ctx, subject, "on");
	ctx.log.note("two_step.enabled");
	ctx.audit.person("two_step.enabled", subject.id);
	return success(undefined);
}

/**
 * Checks an authenticator code and spends it. A right one also stops a reset that is waiting,
 * since the app it would replace is evidently at hand.
 */
export async function verifyTwoStepCode(
	models: AuthModels,
	subjectId: string,
	code: string,
	now: number,
): Promise<Result<void, TwoStepError>> {
	let row = await models.authenticators.findBySubject(subjectId);
	if (!row) return failure(new TwoStepError("missing"));
	if (row.locked_until !== null && row.locked_until > now) {
		return failure(new TwoStepError("locked", row.locked_until));
	}
	if (!(await models.authenticators.reserveAttempt(row, now))) {
		return failure(new TwoStepError("invalid"));
	}

	let secret = await openFor(subjectId, row.sealed_secret);
	if (!secret) throw new Error("The stored authenticator secret cannot be opened");

	let step = await matchStep(secret, code, now);
	let accepted =
		step !== null &&
		step > row.last_used_step &&
		(await models.authenticators.recordUse(row, step, now));
	if (!accepted) return failure(new TwoStepError("invalid"));

	await models.twoStepResets.removeBySubject(subjectId);
	return success(undefined);
}

/** A recovery code as typed, reduced to what was issued: case, spaces, dashes and look-alikes aside. */
function normalizeRecoveryCode(value: string): string {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]/g, "")
		.replaceAll("0", "o")
		.replaceAll("1", "l");
}

/** Spends a recovery code in place of an authenticator code. Locks leave it usable. */
export async function spendRecoveryCode(
	models: AuthModels,
	subjectId: string,
	code: string,
): Promise<Result<void, TwoStepError>> {
	let normalized = normalizeRecoveryCode(code);
	if (normalized.length !== RECOVERY_CODE_LENGTH) return failure(new TwoStepError("invalid"));
	let hash = await digestRecoveryCode(subjectId, normalized);
	if (!(await models.recoveryCodes.spend(subjectId, hash))) {
		return failure(new TwoStepError("invalid"));
	}
	return success(undefined);
}

/** Checks whichever of the two was typed: digits alone are an authenticator code. */
export async function verifyTwoStepProof(
	models: AuthModels,
	subjectId: string,
	proof: string,
	now: number,
): Promise<Result<void, TwoStepError>> {
	let compact = proof.replace(/[\s-]/g, "");
	return /^[0-9]{6}$/.test(compact)
		? await verifyTwoStepCode(models, subjectId, compact, now)
		: await spendRecoveryCode(models, subjectId, proof);
}

/** One random code in the two halves it is shown in. */
function generateRecoveryCode(): string {
	let code = Base32.encode(randomBytes(7)).slice(0, RECOVERY_CODE_LENGTH).toLowerCase();
	return `${code.slice(0, 5)}-${code.slice(5)}`;
}

/**
 * Replaces a subject's recovery codes and keeps the new ones readable in this browser until
 * the person says they saved them.
 */
export async function issueRecoveryCodes(
	models: AuthModels,
	subjectId: string,
	now: number,
): Promise<void> {
	let codes = Array.from({ length: RECOVERY_CODE_COUNT }, generateRecoveryCode);
	let hashes = await Promise.all(
		codes.map((code) => digestRecoveryCode(subjectId, normalizeRecoveryCode(code))),
	);
	await models.recoveryCodes.replace(subjectId, hashes);
	setShownRecoveryCodes({
		subjectId,
		sealed: await sealFor(subjectId, codes.join(" ")),
		issuedAt: now,
	});
}

/** The new recovery codes this browser still has to show a subject, or `null` once they are saved. */
export async function readShownRecoveryCodes(
	subjectId: string,
	now: number,
): Promise<string[] | null> {
	let shown = getShownRecoveryCodes();
	if (!shown || shown.subjectId !== subjectId || now - shown.issuedAt > SHOWN_CODES_TTL) {
		return null;
	}
	return (await openFor(subjectId, shown.sealed))?.split(" ") ?? null;
}

/** Turns two-step sign-in off for a subject, with everything that belonged to it. */
export async function removeTwoStep(models: AuthModels, subjectId: string): Promise<void> {
	await models.authenticators.removeBySubject(subjectId);
	await models.recoveryCodes.removeBySubject(subjectId);
	await models.twoStepResets.removeBySubject(subjectId);
}

/** What can happen to two-step sign-in that its owner should hear about. */
export type TwoStepChange = "on" | "off" | "reset" | "recoveryCodeUsed" | "recoveryCodesReplaced";

/** Mails a subject that two-step sign-in changed, so a change they did not make is noticed. */
export async function notifyTwoStep(
	ctx: AppContext,
	subject: { email_address: string },
	change: TwoStepChange,
): Promise<void> {
	let queued = await ctx.email.queue(emails.twoStepChanged, {
		to: subject.email_address,
		props: { change },
	});
	if (isFailure(queued)) {
		ctx.log.warn("two_step.notice_not_queued", { error: queued.error.message });
	}
}
