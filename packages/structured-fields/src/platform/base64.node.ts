/**
 * The `#platform/base64` variant Node resolves: `Buffer` decodes base64 about three times
 * faster there than `Uint8Array.fromBase64`, so this file checks the forgiving base64 rules
 * `Buffer` leaves out and copies its bytes into a `Uint8Array` of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Buffer } from "node:buffer";

import type { Base64Platform } from "./types.js";

import web from "./base64.web.js";

/** `=`, the pad character. */
const PAD = 0x3d;

/**
 * Decodes base64 text by the forgiving algorithm: at most two `=` are stripped from a text
 * whose length is a multiple of four, and any `=` left, or a lone trailing character,
 * fails. The copy leaves `Buffer`'s shared pool behind, so the bytes own their buffer.
 *
 * @param text - The text between a Byte Sequence's colons, already restricted to the base64
 *   alphabet and `=`
 * @returns The bytes, or `null`
 */
function decode(text: string): Uint8Array | null {
	let length = text.length;
	let content = length;
	if (length % 4 === 0 && text.charCodeAt(length - 1) === PAD) {
		content -= text.charCodeAt(length - 2) === PAD ? 2 : 1;
	}
	if (content % 4 === 1) return null;
	let pad = text.indexOf("=");
	if (pad !== -1 && pad < content) return null;
	return new Uint8Array(Buffer.from(content === length ? text : text.slice(0, content), "base64"));
}

/** Decodes through `Buffer`; encodes as the portable variant does, which is as fast here. */
export default {
	variant: "node",
	decode,
	encode: web.encode,
} satisfies Base64Platform;
