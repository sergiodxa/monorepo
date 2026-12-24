/**
 * Builds every address a wiki links to from the path it is mounted at, so the same pages work at `/`,
 * `/wiki` or `/docs` and in each language without a link written by hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { trimSlashes } from "./slashes.js";

/** Builds the wiki's links. */
export interface Addresses {
	/** The path the wiki is mounted at with no slash at its end: empty when mounted at `/`. */
	readonly base: string;
	/** The home page in a language. */
	home(language: string): string;
	/** A page in a language, whether it exists or not. */
	page(slug: string, language: string): string;
	/** The search, which reads the words to look for from `q`. */
	search(language: string): string;
	/** Every page in order. */
	index(language: string): string;
	/** A category by its name in the fallback language. */
	category(name: string, language: string): string;
	/** The pages that link to one. */
	links(slug: string, language: string): string;
	/** Leads to any page. */
	random(language: string): string;
}

/** The first segment of the wiki's own screens, so that a page may be called "Search". */
export const TOOLS_SEGMENT = "-";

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
	let mount = trimSlashes(options.base);
	let base = mount === "" ? "" : `/${mount}`;

	function root(language: string): string {
		return language === options.fallback ? base : `${base}/${encodeURIComponent(language)}`;
	}

	function tool(path: string, language: string): string {
		return `${root(language)}/${TOOLS_SEGMENT}/${path}`;
	}

	return {
		base,
		home(language) {
			return root(language) || "/";
		},
		page(slug, language) {
			if (slug === "home") return root(language) || "/";
			return `${root(language)}/${encodePath(slug)}`;
		},
		search: (language) => tool("search", language),
		index: (language) => tool("index", language),
		category: (name, language) => tool(`category/${encodePath(name)}`, language),
		links: (slug, language) => tool(`links/${encodePath(slug)}`, language),
		random: (language) => tool("random", language),
	};
}

/** Encodes each segment of a path, keeping its slashes. */
function encodePath(path: string): string {
	return path.split("/").map(encodeURIComponent).join("/");
}
