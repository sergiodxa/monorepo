/**
 * The keys two-step sign-in runs on, each derived from the `TWO_STEP_SECRET` this worker holds
 * outside the database. A copy of the database alone can therefore neither produce a code nor
 * check a guessed recovery code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Base64Url, hmac, importKey, open, seal } from "@sdxc/crypto";
import { isFailure, unwrap } from "@sdxc/result";
import { env } from "cloudflare:workers";

/** Shortest secret accepted, so a forgotten or placeholder value fails instead of protecting nothing. */
const SECRET_MIN_LENGTH = 32;

/** Separates the subject from the value sealed for it; ids are UUIDs, so it appears in none. */
const OWNER_SEPARATOR = ":";

/**
 * A digest of `message` under this worker's secret, for a purpose of its own.
 *
 * @throws When the secret is missing or short, so two-step sign-in stops rather than weakens.
 */
async function derive(message: string): Promise<Uint8Array> {
	let secret = env.TWO_STEP_SECRET;
	if (!secret || secret.length < SECRET_MIN_LENGTH) {
		throw new Error("TWO_STEP_SECRET must be set to at least 32 characters");
	}
	return unwrap(await hmac.sign(secret, message));
}

/** The key sealed values are encrypted with. */
async function sealingKey(): Promise<CryptoKey> {
	return unwrap(await importKey(Base64Url.encode(await derive("seal"))));
}

/** Encrypts a value for one subject, whose id is sealed with it. */
export async function sealFor(subjectId: string, value: string): Promise<string> {
	return unwrap(await seal(await sealingKey(), `${subjectId}${OWNER_SEPARATOR}${value}`));
}

/**
 * Decrypts a value sealed for one subject.
 *
 * @returns The value, or `null` when it was altered, sealed under another secret or sealed for someone else.
 */
export async function openFor(subjectId: string, sealed: string): Promise<string | null> {
	let opened = await open(await sealingKey(), sealed);
	if (isFailure(opened)) return null;
	let owner = `${subjectId}${OWNER_SEPARATOR}`;
	return opened.data.startsWith(owner) ? opened.data.slice(owner.length) : null;
}

/** The stored form of a recovery code, which only this worker can compute. */
export async function digestRecoveryCode(subjectId: string, code: string): Promise<string> {
	return Base64Url.encode(await derive(`recovery-code:${subjectId}:${code}`));
}

/** The token a reset's cancel link carries. It is computed, so every reminder links the same way. */
export async function resetCancelToken(resetId: string): Promise<string> {
	return Base64Url.encode(await derive(`cancel-reset:${resetId}`));
}

/**
 * The token a recovery's stop link carries. It names the recovery by its date, so a link from an
 * earlier one stops nothing.
 */
export async function recoveryStopToken(backupId: string, opensAt: number): Promise<string> {
	return Base64Url.encode(await derive(`stop-recovery:${backupId}:${opensAt}`));
}

/** The token the link that undoes a change of address carries. */
export async function emailUndoToken(changeId: string): Promise<string> {
	return Base64Url.encode(await derive(`undo-email-change:${changeId}`));
}
