/**
 * The `#platform/text` variant Bun resolves: `Buffer#utf8Write` writes the text into the
 * output without the view `encodeInto` needs, and a native byte scan of what it wrote
 * replaces `isWellFormed`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Buffer } from "node:buffer";

import type { TextPlatform } from "./types.js";

import { holdsLoneSurrogate } from "./replaced.js";

/** `Buffer#utf8Write`, which accepts any `Uint8Array` as its receiver. */
const UTF8_WRITE = (
	Buffer.prototype as unknown as {
		utf8Write: (this: Uint8Array, value: string, offset: number, length: number) => number;
	}
).utf8Write;

export default {
	variant: "bun",
	writeUtf8(buffer, value, at) {
		let written = UTF8_WRITE.call(buffer, value, at, buffer.length - at);
		return holdsLoneSurrogate(buffer, value, at, at + written) ? -1 : written;
	},
} satisfies TextPlatform;
