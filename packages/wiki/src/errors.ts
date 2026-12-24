/**
 * The errors a wiki returns, one class per part that can fail, so a caller tells a source that could
 * not be read from content or a theme its author has to fix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A source could not answer; its `cause` is what the storage reported. */
export class WikiSourceError extends Error {
	override name = "WikiSourceError";
}

/** What a {@link WikiContentError} is made with. */
export interface WikiContentErrorOptions extends ErrorOptions {
	page?: { slug: string; language: string };
}

/** A page's frontmatter or Markdown is invalid; the message names the page and what to correct. */
export class WikiContentError extends Error {
	override name = "WikiContentError";
	/** The page to correct; absent from an error about several, whose `cause` lists them. */
	readonly page?: { slug: string; language: string };

	/**
	 * @param message - What to correct
	 * @param options - The page it is about and what caused it
	 */
	constructor(message: string, options: WikiContentErrorOptions = {}) {
		super(message, options);
		this.page = options.page;
	}
}

/** A theme's template is invalid or failed to render; the message names the template. */
export class WikiThemeError extends Error {
	override name = "WikiThemeError";
}
