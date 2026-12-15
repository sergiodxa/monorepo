/**
 * The contract every `#platform/escape` variant meets. TypeScript checks each variant file
 * against it, so `highlight` writes one string on every runtime and the tests can name which
 * variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One runtime's fastest way to escape a token's text for markup. */
export interface EscapePlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "bun" | "web";
	/**
	 * Replaces `&`, `<` and `>` with `&amp;`, `&lt;` and `&gt;`, keeping quotes as written, so
	 * the markup is safe as element content.
	 */
	escapeMarkup: (text: string) => string;
}
