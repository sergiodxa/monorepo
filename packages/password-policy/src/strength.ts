/**
 * A rough strength reading for a form to show while a password is typed. It is small and
 * synchronous so a browser can run it on every keystroke, and it scores length left after
 * predictable runs, following NIST's advice that length matters more than symbols.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import { checkIdentifiers } from "./context.js";
import { foldPassword } from "./normalize.js";

/** Fewest unpredictable characters read as `fair`. */
const FAIR_LENGTH = 12;

/** Fewest unpredictable characters read as `strong`. */
const STRONG_LENGTH = 16;

/** Letter rows of a QWERTY keyboard, whose neighbors are typed without thinking. */
const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

/** How hard a password looks to guess. */
export type PasswordStrength = "weak" | "fair" | "strong";

/** Options of {@link estimatePasswordStrength}. */
export interface PasswordStrengthOptions {
	/** The account's emails and usernames; a password built from one reads as `weak`. */
	identifiers?: string[];
}

/** Whether `next` is what a guesser tries after `previous`: a repeat, a step, or the key beside it. */
function isPredictable(previous: string, next: string): boolean {
	let step = next.codePointAt(0)! - previous.codePointAt(0)!;
	if (Math.abs(step) <= 1) return true;

	return KEYBOARD_ROWS.some((row) => {
		let from = row.indexOf(previous);
		let to = row.indexOf(next);
		return from !== -1 && to !== -1 && Math.abs(from - to) === 1;
	});
}

/**
 * Estimates how hard a password is to guess. It is advice for the person typing: a common
 * or breached password can still read as `fair`, so `checkPassword` decides what is stored.
 *
 * @example
 * estimatePasswordStrength("correct horse battery"); // "strong"
 */
export function estimatePasswordStrength(
	candidate: string,
	{ identifiers = [] }: PasswordStrengthOptions = {},
): PasswordStrength {
	if (isFailure(checkIdentifiers(candidate, identifiers))) return "weak";

	/** A run starts at its third character, so the neighbors inside ordinary words still count. */
	let characters = Array.from(foldPassword(candidate));
	let unpredictable = characters.filter((character, index) => {
		let previous = characters[index - 1];
		let earlier = characters[index - 2];
		if (previous === undefined || earlier === undefined) return true;
		return !(isPredictable(earlier, previous) && isPredictable(previous, character));
	});

	/** Repeating a short word adds length and little else, so each character counts twice at most. */
	let length = Math.min(unpredictable.length, new Set(characters).size * 2);

	if (length >= STRONG_LENGTH) return "strong";
	if (length >= FAIR_LENGTH) return "fair";
	return "weak";
}
