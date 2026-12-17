/**
 * The number a person reads out when they ask for help, such as `094-171-9670`. It is computed
 * from the account's id, so every account has had one from its first day and nothing stores it,
 * and the id itself stays out of sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sha256 } from "@sdxc/crypto/sync";

/** How many digits a number has. People have written theirs down, so it stays as it is. */
const DIGITS = 10;

/** One more than the highest number. */
const NUMBERS = 10n ** BigInt(DIGITS);

/** A number as someone may type it: grouped, with spaces, or only its digits. */
const TYPED = /^\d{3}[\s-]?\d{3}[\s-]?\d{4}$/;

/**
 * The number of an account, always the same for the same id. Two accounts can share one, so it
 * helps to find a person and never proves who they are.
 *
 * @example accountNumber(subject.id); // "094-171-9670"
 */
export function accountNumber(subjectId: string): string {
	let digest = sha256(subjectId);
	let value = new DataView(digest.buffer, digest.byteOffset).getBigUint64(0) % NUMBERS;
	let digits = value.toString().padStart(DIGITS, "0");
	return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** A typed account number as {@link accountNumber} writes it, or `null` when it is none. */
export function readAccountNumber(typed: string): string | null {
	if (!TYPED.test(typed)) return null;
	let digits = typed.replaceAll(/\D/g, "");
	return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}
