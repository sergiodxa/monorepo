/**
 * Makes a password out of random words, for a form that offers one to a person who cannot
 * think of any. It runs on Web Crypto and a small word list, so a browser can generate the
 * password and the server first sees it when the form is submitted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { randomBytes } from "@sdxc/crypto";

import { WORDS } from "./words.data.js";

/** Words in a generated password, enough for 50 bits of randomness. */
export const DEFAULT_PASSWORD_WORDS = 5;

/** Options of {@link generatePassword}. */
export interface GeneratePasswordOptions {
	/** How many words to use, each adding 10 bits. Defaults to {@link DEFAULT_PASSWORD_WORDS}. */
	words?: number;
	/** What goes between the words. Defaults to `"-"`. */
	separator?: string;
}

/**
 * Generates a password of random words, easy to read out, copy down and remember. Every
 * word is equally likely, since the list's length is a power of two and each draw takes
 * exactly that many random bits.
 *
 * @throws {RangeError} When `words` is not a whole number of at least 1.
 * @example
 * generatePassword(); // "maple-rocket-velvet-otter-canoe"
 */
export function generatePassword({
	words = DEFAULT_PASSWORD_WORDS,
	separator = "-",
}: GeneratePasswordOptions = {}): string {
	if (!Number.isInteger(words) || words < 1) {
		throw new RangeError("A generated password needs at least one word");
	}

	let bytes = randomBytes(words * 2);
	return Array.from({ length: words }, (_, index) => {
		let drawn = (bytes[index * 2]! << 8) | bytes[index * 2 + 1]!;
		return WORDS[drawn & (WORDS.length - 1)]!;
	}).join(separator);
}
