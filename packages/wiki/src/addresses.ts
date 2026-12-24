/**
 * Builds every address a wiki links to from the path it is mounted at, so the same pages work at `/`,
 * `/wiki` or `/docs` and in each language without a link written by hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Builds the wiki's links. */
export interface Addresses {
	/** The path the wiki is mounted at with no slash at its end: empty when mounted at `/`. */
	readonly base: string;
	/** The home page in a language. */
	home(language: string): string;
	/** A page in a language, whether it exists or not. */
	page(slug: string, language: string): string;
}

/** What {@link createAddresses} reads. */
export interface AddressesOptions {
	/** The path the wiki is mounted at. */
	base: string;
	/** The language served without a prefix. */
	fallback: string;
}

/**
 * @param options - Where the wiki is mounted and its fallback language
 * @returns Links whose segments are encoded, so a title in any script makes a valid address
 * @example createAddresses({ base: "/wiki", fallback: "en" }).page("caves", "es") // "/wiki/es/caves"
 */
export function createAddresses(options: AddressesOptions): Addresses {
	let base = options.base.replace(/^\/*/, "/").replace(/\/+$/, "");

	function root(language: string): string {
		return language === options.fallback ? base : `${base}/${encodeURIComponent(language)}`;
	}

	return {
		base,
		home(language) {
			return root(language) || "/";
		},
		page(slug, language) {
			if (slug === "home") return root(language) || "/";
			return `${root(language)}/${slug.split("/").map(encodeURIComponent).join("/")}`;
		},
	};
}
