/**
 * Finds a lone surrogate after the fact in text a UTF-8 writer has already written, for the
 * runtimes whose `Buffer#indexOf` scans bytes natively: a writer turns each lone surrogate into
 * U+FFFD, whose bytes start with 0xEF, so text without that byte needs no further check.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Buffer } from "node:buffer";

/** `Buffer#indexOf`, which accepts any `Uint8Array` as its receiver. */
const INDEX_OF = Buffer.prototype.indexOf as (
	this: Uint8Array,
	value: number,
	byteOffset: number,
) => number;

/** A string with ES2024's `isWellFormed`, which every supported runtime ships. */
interface WellFormedString {
	isWellFormed(): boolean;
}

/**
 * Whether written text holds a lone surrogate. A 0xEF sentinel past the text stops the scan
 * there; only text holding a 0xEF of its own, from U+F000 to U+FFFF, is checked code unit by
 * code unit.
 *
 * @param buffer The output, with room for one byte past the text.
 * @param value The string that was written.
 * @param start Offset of its first byte.
 * @param end Offset just past its last byte.
 */
export function holdsLoneSurrogate(
	buffer: Uint8Array,
	value: string,
	start: number,
	end: number,
): boolean {
	buffer[end] = 0xef;
	let found = INDEX_OF.call(buffer, 0xef, start);
	if (found === -1 || found >= end) return false;
	return !(value as unknown as WellFormedString).isWellFormed();
}
