/**
 * The `#platform/v4` variant Node resolves: its Web Crypto generator formats each value in
 * JavaScript, so writing one from a pooled draw through a hex table is faster there, with the
 * same 122 random bits and the same lowercase form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { BYTE_HEX, ENTROPY, take } from "../lib/entropy.js";

import type { V4Platform } from "./types.js";

/**
 * Writes 16 pooled random bytes as a version 4 UUID, setting the version nibble to `4` and the
 * variant bits to `10` as RFC 9562 requires.
 */
function generate(): string {
	let at = take(16);
	let bytes = ENTROPY.bytes;
	return (
		BYTE_HEX[bytes[at]!]! +
		BYTE_HEX[bytes[at + 1]!]! +
		BYTE_HEX[bytes[at + 2]!]! +
		BYTE_HEX[bytes[at + 3]!]! +
		"-" +
		BYTE_HEX[bytes[at + 4]!]! +
		BYTE_HEX[bytes[at + 5]!]! +
		"-" +
		BYTE_HEX[(bytes[at + 6]! & 0x0f) | 0x40]! +
		BYTE_HEX[bytes[at + 7]!]! +
		"-" +
		BYTE_HEX[(bytes[at + 8]! & 0x3f) | 0x80]! +
		BYTE_HEX[bytes[at + 9]!]! +
		"-" +
		BYTE_HEX[bytes[at + 10]!]! +
		BYTE_HEX[bytes[at + 11]!]! +
		BYTE_HEX[bytes[at + 12]!]! +
		BYTE_HEX[bytes[at + 13]!]! +
		BYTE_HEX[bytes[at + 14]!]! +
		BYTE_HEX[bytes[at + 15]!]!
	);
}

/** Generates from the pooled entropy. */
export default {
	variant: "node",
	generate,
} satisfies V4Platform;
