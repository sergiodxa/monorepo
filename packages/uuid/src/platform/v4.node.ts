/**
 * The `#platform/v4` variant Node resolves: its Web Crypto generator formats each value in
 * JavaScript, so writing one flat from a pooled draw through character-code tables is faster
 * there, with the same 122 random bits and the same lowercase form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { ENTROPY, take } from "../lib/entropy.js";

import type { V4Platform } from "./types.js";

/** The character code of each byte's first hex digit. */
const HIGH = Uint8Array.from({ length: 256 }, (_, byte) => (byte >> 4).toString(16).charCodeAt(0));

/** The character code of each byte's second hex digit. */
const LOW = Uint8Array.from({ length: 256 }, (_, byte) => (byte & 15).toString(16).charCodeAt(0));

/**
 * Writes 16 pooled random bytes as a version 4 UUID, setting the version nibble to `4` and the
 * variant bits to `10` as RFC 9562 requires. One `String.fromCharCode` call hands back a flat
 * string, which V8 reads without first flattening a rope.
 */
function generate(): string {
	let at = take(16);
	let bytes = ENTROPY.bytes;
	let b0 = bytes[at]!;
	let b1 = bytes[at + 1]!;
	let b2 = bytes[at + 2]!;
	let b3 = bytes[at + 3]!;
	let b4 = bytes[at + 4]!;
	let b5 = bytes[at + 5]!;
	let b6 = (bytes[at + 6]! & 0x0f) | 0x40;
	let b7 = bytes[at + 7]!;
	let b8 = (bytes[at + 8]! & 0x3f) | 0x80;
	let b9 = bytes[at + 9]!;
	let b10 = bytes[at + 10]!;
	let b11 = bytes[at + 11]!;
	let b12 = bytes[at + 12]!;
	let b13 = bytes[at + 13]!;
	let b14 = bytes[at + 14]!;
	let b15 = bytes[at + 15]!;
	return String.fromCharCode(
		HIGH[b0]!,
		LOW[b0]!,
		HIGH[b1]!,
		LOW[b1]!,
		HIGH[b2]!,
		LOW[b2]!,
		HIGH[b3]!,
		LOW[b3]!,
		45,
		HIGH[b4]!,
		LOW[b4]!,
		HIGH[b5]!,
		LOW[b5]!,
		45,
		HIGH[b6]!,
		LOW[b6]!,
		HIGH[b7]!,
		LOW[b7]!,
		45,
		HIGH[b8]!,
		LOW[b8]!,
		HIGH[b9]!,
		LOW[b9]!,
		45,
		HIGH[b10]!,
		LOW[b10]!,
		HIGH[b11]!,
		LOW[b11]!,
		HIGH[b12]!,
		LOW[b12]!,
		HIGH[b13]!,
		LOW[b13]!,
		HIGH[b14]!,
		LOW[b14]!,
		HIGH[b15]!,
		LOW[b15]!,
	);
}

/** Generates from the pooled entropy. */
export default {
	variant: "node",
	generate,
} satisfies V4Platform;
