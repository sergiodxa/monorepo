/**
 * The `#platform/v7` variant Node resolves: V8 keeps a string joined with `+` as a rope that the
 * first read flattens, so writing all 36 character codes in one `String.fromCharCode` call hands
 * back a flat string that costs about half as much to generate and read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { V7Platform } from "./types.js";

/** The character code of each byte's first hex digit. */
const HIGH = Uint8Array.from({ length: 256 }, (_, byte) => (byte >> 4).toString(16).charCodeAt(0));

/** The character code of each byte's second hex digit. */
const LOW = Uint8Array.from({ length: 256 }, (_, byte) => (byte & 15).toString(16).charCodeAt(0));

/**
 * The character codes of the last prefix written, recomputed only when the prefix changes,
 * which happens once a millisecond.
 */
const PREFIX = { text: "", codes: new Uint16Array(14) };

/** The prefix's 14 character codes, cached for every value of its millisecond. */
function prefixCodes(prefix: string): Uint16Array {
	if (prefix !== PREFIX.text) {
		for (let index = 0; index < 14; index++) PREFIX.codes[index] = prefix.charCodeAt(index);
		PREFIX.text = prefix;
	}
	return PREFIX.codes;
}

/** Writes the value's 36 character codes in one call. */
function write(prefix: string, counter: number, bytes: Uint8Array, at: number): string {
	let p = prefixCodes(prefix);
	let version = 0x70 | (counter >> 8);
	let low = counter & 0xff;
	let variant = 0x80 | (bytes[at]! & 0x3f);
	let b1 = bytes[at + 1]!;
	let b2 = bytes[at + 2]!;
	let b3 = bytes[at + 3]!;
	let b4 = bytes[at + 4]!;
	let b5 = bytes[at + 5]!;
	let b6 = bytes[at + 6]!;
	let b7 = bytes[at + 7]!;
	return String.fromCharCode(
		p[0]!,
		p[1]!,
		p[2]!,
		p[3]!,
		p[4]!,
		p[5]!,
		p[6]!,
		p[7]!,
		p[8]!,
		p[9]!,
		p[10]!,
		p[11]!,
		p[12]!,
		p[13]!,
		HIGH[version]!,
		LOW[version]!,
		HIGH[low]!,
		LOW[low]!,
		45,
		HIGH[variant]!,
		LOW[variant]!,
		HIGH[b1]!,
		LOW[b1]!,
		45,
		HIGH[b2]!,
		LOW[b2]!,
		HIGH[b3]!,
		LOW[b3]!,
		HIGH[b4]!,
		LOW[b4]!,
		HIGH[b5]!,
		LOW[b5]!,
		HIGH[b6]!,
		LOW[b6]!,
		HIGH[b7]!,
		LOW[b7]!,
	);
}

/** Writes each value flat. */
export default {
	variant: "node",
	write,
} satisfies V7Platform;
