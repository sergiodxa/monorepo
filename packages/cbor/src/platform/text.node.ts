/**
 * The `#platform/text` variant Node resolves: `TextEncoder#encodeInto` writes the text, and a
 * native byte scan of what it wrote replaces `isWellFormed`, which V8 runs at half the speed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { TextPlatform } from "./types.js";

import { holdsLoneSurrogate } from "./replaced.js";

/** The one encoder every call writes through. */
const ENCODER = new TextEncoder();

export default {
	variant: "node",
	writeUtf8(buffer, value, at) {
		let written = ENCODER.encodeInto(value, buffer.subarray(at)).written;
		return holdsLoneSurrogate(buffer, value, at, at + written) ? -1 : written;
	},
} satisfies TextPlatform;
