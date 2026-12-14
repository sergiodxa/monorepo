/**
 * The `#platform/reader` variant workerd, browsers and unknown runtimes resolve: a native
 * `indexOf` per boundary finds the end of an unquoted field fastest on V8, and records are
 * keyed by assignment, which runs where code generation from strings is forbidden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ReaderPlatform } from "./types.js";

/** Finds field ends through `indexOf` cursors and assigns record keys. */
export default {
	variant: "web",
	scanByCode: false,
	compileRecord: () => undefined,
} satisfies ReaderPlatform;
