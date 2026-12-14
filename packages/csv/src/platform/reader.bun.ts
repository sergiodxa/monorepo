/**
 * The `#platform/reader` variant Bun resolves: JavaScriptCore runs a loop over character codes
 * faster than it calls `indexOf` for the short fields a CSV file is made of, and assigns record
 * keys about as fast as it builds a compiled literal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ReaderPlatform } from "./types.js";

/** Finds field ends by comparing each character code and assigns record keys. */
export default {
	variant: "bun",
	scanByCode: true,
	compileRecord: () => undefined,
} satisfies ReaderPlatform;
