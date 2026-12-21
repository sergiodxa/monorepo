/**
 * Passkey ceremonies for this server: issuing each ceremony's options with a challenge kept
 * in the browser's session, enrolling a verified credential for the signed-in subject, and
 * resolving a sign-in assertion to the subject who owns the passkey that signed it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Base64Url } from "@sdxc/crypto";
import { toMs } from "@sdxc/duration";
import { CounterError } from "@sdxc/passkey/server";
import { failure, isFailure, success } from "@sdxc/result";
import { parse } from "@sdxc/user-agent";

import type { PasskeyCeremony } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { Passkey } from "~/app/models/passkeys";

import emails from "~/app/emails";
import { setPasskeyChallenge, takePasskeyChallenge } from "~/app/http/middleware/session";
import { relyingParty } from "~/app/initializers/passkeys";

/** How long an issued challenge can be answered; an older one is refused like a missing one. */
export const PASSKEY_CHALLENGE_TTL = toMs("5 minutes");

/** Longest name a passkey keeps, so a pasted paragraph cannot fill the account page. */
export const PASSKEY_NAME_MAX_LENGTH = 64;

/**
 * Why a passkey ceremony did not complete: a missing, spent or stale `challenge`; a response
 * the relying party `rejected`; a passkey `unknown` to this server; one `suspended` after its
 * counter went backwards; or a `duplicate` of one already enrolled.
 */
export type PasskeyRefusal = "challenge" | "rejected" | "unknown" | "suspended" | "duplicate";

/** A ceremony that did not complete, and why, for the log and the page's message. */
export class PasskeyCeremonyError extends Error {
	readonly reason: PasskeyRefusal;
	/** The passkey the browser used, for an `unknown` refusal only, so it can be told to forget it. */
	readonly credentialId: string | null;

	/**
	 * @param reason - Why the ceremony was refused.
	 * @param credentialId - The base64url id of a passkey this server does not hold.
	 */
	constructor(reason: PasskeyRefusal, credentialId: string | null = null) {
		super(`Passkey ceremony refused: ${reason}`);
		this.name = "PasskeyCeremonyError";
		this.reason = reason;
		this.credentialId = credentialId;
	}
}

/**
 * The name a new passkey is listed under: the browser and system it was enrolled from,
 * which is how a person tells their devices apart until they rename one.
 *
 * @example
 * passkeyName("Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) … Safari/604.1"); // "Safari on iOS"
 */
export function passkeyName(userAgent: string | null): string {
	let { browser, os } = parse(userAgent ?? "");
	if (browser.name && os.name) return `${browser.name} on ${os.name}`;
	return browser.name ?? os.name ?? "Passkey";
}

/** A challenge for a ceremony that is still fresh, or `null` when none can be answered. */
function freshChallenge(ceremony: PasskeyCeremony, now: number): string | null {
	let state = takePasskeyChallenge(ceremony);
	if (!state) return null;
	if (now - state.issuedAt >= PASSKEY_CHALLENGE_TTL) return null;
	return state.challenge;
}

/**
 * Parses a ceremony response posted as a JSON string. The relying party validates its
 * shape before reading any field, so a parsed value only has to be JSON here.
 */
function parseResponse<T>(value: string): T | null {
	try {
		return JSON.parse(value) as T;
	} catch {
		return null;
	}
}

/**
 * Issues enrolment options for the signed-in subject and keeps the challenge in this
 * browser's session. The subject's existing passkeys are excluded, so the browser refuses
 * to enrol a device twice, and the credential is discoverable so it signs in by itself.
 *
 * @returns The options as JSON, for the page to hand to the browser's ceremony.
 */
export function issuePasskeyEnrolment(
	ctx: AppContext,
	subject: { id: string; email_address: string; display_name: string },
	existing: Passkey[],
): string {
	let { challenge, options } = relyingParty(ctx.url).register({
		user: { id: subject.id, name: subject.email_address, displayName: subject.display_name },
		exclude: existing.map((passkey) => ({
			id: passkey.credential_id,
			transports: JSON.parse(passkey.transports) as AuthenticatorTransport[],
		})),
		residentKey: "required",
	});
	setPasskeyChallenge("registration", challenge, Date.now());
	return JSON.stringify(options);
}

/**
 * Verifies an enrolment response against this browser's challenge and stores the passkey
 * for the subject, then mails the subject that it was added. The challenge is spent
 * whether or not the response verifies.
 *
 * @param response - The registration response, as the JSON string the page posted.
 */
export async function enrolPasskey(
	ctx: AppContext,
	subjectId: string,
	response: string,
): Promise<Result<Passkey, PasskeyCeremonyError>> {
	let challenge = freshChallenge("registration", Date.now());
	if (!challenge) return failure(new PasskeyCeremonyError("challenge"));

	let parsed = parseResponse<RegistrationResponseJSON>(response);
	if (!parsed) return failure(new PasskeyCeremonyError("rejected"));

	let verified = await relyingParty(ctx.url).verifyRegistration(parsed, { challenge });
	if (isFailure(verified)) {
		ctx.log.note("passkey.enrol_rejected", { reason: verified.error.name });
		return failure(new PasskeyCeremonyError("rejected"));
	}

	let name = passkeyName(ctx.request.headers.get("user-agent"));
	let created = await ctx.models.passkeys.enrol(subjectId, verified.data, name);
	if (isFailure(created)) return failure(new PasskeyCeremonyError("duplicate"));

	let subject = await ctx.models.subjects.find(subjectId);
	if (subject) {
		let queued = await ctx.email.queue(emails.passkeyAdded, {
			to: subject.email_address,
			props: { name },
		});
		if (isFailure(queued)) {
			ctx.log.warn("passkey.notice_not_queued", { error: queued.error.message });
		}
	}

	ctx.log.note("passkey.enrolled");
	ctx.audit.person("passkey.added", subjectId);
	return success(created.data);
}

/**
 * Issues usernameless sign-in options and keeps the challenge in this browser's session,
 * so the browser offers every passkey it holds for this server.
 *
 * @returns The options as JSON, for the page to hand to the browser's ceremony.
 */
export function issuePasskeySignIn(ctx: AppContext): string {
	let { challenge, options } = relyingParty(ctx.url).authenticate();
	setPasskeyChallenge("authentication", challenge, Date.now());
	return JSON.stringify(options);
}

/**
 * Verifies a sign-in assertion and answers the subject who owns the passkey that signed
 * it. The user handle must name that subject, and the counter is recorded with a
 * conditional write; a counter that went backwards suspends the passkey for good.
 *
 * @param response - The authentication response, as the JSON string the page posted.
 * @returns The passkey's owner, and when the passkey was added.
 */
export async function verifyPasskeySignIn(
	ctx: AppContext,
	response: string,
): Promise<Result<{ subjectId: string; addedAt: number }, PasskeyCeremonyError>> {
	let now = Date.now();
	let challenge = freshChallenge("authentication", now);
	if (!challenge) return failure(new PasskeyCeremonyError("challenge"));

	let parsed = parseResponse<AuthenticationResponseJSON>(response);
	if (!parsed || typeof parsed.id !== "string") {
		return failure(new PasskeyCeremonyError("rejected"));
	}

	let passkey = await ctx.models.passkeys.findByCredentialId(parsed.id);
	if (!passkey) return failure(new PasskeyCeremonyError("unknown", parsed.id));
	if (passkey.suspended_at !== null) return failure(new PasskeyCeremonyError("suspended"));

	let verified = await relyingParty(ctx.url).verifyAuthentication(parsed, {
		challenge,
		passkey: { id: passkey.credential_id, publicKey: passkey.public_key, counter: passkey.counter },
	});

	if (isFailure(verified)) {
		if (verified.error instanceof CounterError) {
			await ctx.models.passkeys.suspend(passkey.id, now);
			ctx.log.warn("passkey.suspended", { passkey_id: passkey.id });
			ctx.audit.system("passkey.suspended", { subjectId: passkey.subject_id });
			return failure(new PasskeyCeremonyError("suspended"));
		}
		ctx.log.note("passkey.sign_in_rejected", { reason: verified.error.name });
		return failure(new PasskeyCeremonyError("rejected"));
	}

	let handle = verified.data.userHandle;
	if (handle !== null && handle !== Base64Url.encode(passkey.subject_id)) {
		ctx.log.warn("passkey.handle_mismatch", { passkey_id: passkey.id });
		return failure(new PasskeyCeremonyError("rejected"));
	}

	if (!(await ctx.models.passkeys.recordUse(passkey, verified.data.counter, now))) {
		return failure(new PasskeyCeremonyError("rejected"));
	}

	ctx.log.set({ passkey: { id: passkey.id } });
	return success({ subjectId: passkey.subject_id, addedAt: passkey.created_at });
}
