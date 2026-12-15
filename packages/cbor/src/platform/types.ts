/**
 * The contract every `#platform/text` variant meets. TypeScript checks each variant file
 * against it, so the encoder gets one shape on every runtime and the tests can name which
 * variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One runtime's fastest way to write a long string as UTF-8 and refuse a lone surrogate. */
export interface TextPlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "bun" | "node" | "web";
	/**
	 * Writes the string's UTF-8 bytes into `buffer` at `at`, which has room for three bytes per
	 * code unit and one more, and answers how many it wrote, or -1 when the string holds a lone
	 * surrogate, which UTF-8 cannot represent.
	 */
	writeUtf8: (buffer: Uint8Array, value: string, at: number) => number;
}
