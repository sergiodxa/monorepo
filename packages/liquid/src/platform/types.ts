/**
 * The contract every `#platform/escape` variant meets. TypeScript checks each variant file
 * against it, so `escape` writes one string on every runtime and the tests can name which
 * variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One runtime's fastest way to escape text for HTML. */
export interface EscapePlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "bun" | "web";
	/**
	 * Replaces `&`, `<`, `>`, `"` and `'` with `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&#39;`,
	 * returning a text with none of them unchanged.
	 */
	escapeHTML: (text: string) => string;
}
