/**
 * The `#platform/text` variant workerd, browsers and any other runtime resolve: a lone
 * surrogate is found by `isWellFormed`, and the text written by `TextEncoder#encodeInto`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { TextPlatform } from "./types.js";

/** The one encoder every call writes through. */
const ENCODER = new TextEncoder();

/** A string with ES2024's `isWellFormed`, which every supported runtime ships. */
interface WellFormedString {
	isWellFormed(): boolean;
}

export default {
	variant: "web",
	writeUtf8(buffer, value, at) {
		if (!(value as unknown as WellFormedString).isWellFormed()) return -1;
		return ENCODER.encodeInto(value, buffer.subarray(at)).written;
	},
} satisfies TextPlatform;
