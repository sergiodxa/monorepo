/**
 * What an address of the wiki may answer, and the questions every address asks the source: the languages a
 * page exists in, and the page another name leads to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { Addresses } from "../addresses.js";
import type { WikiSourceError } from "../errors.js";
import type { Page, WikiSource } from "../types.js";

/** The page a wiki opens with, whose address is the wiki's own. */
export const HOME_SLUG = "home";

/** A page to show, and the interface around it. */
export interface PageFound {
	kind: "page";
	page: Page;
	/** The interface's language, which differs from the page's own when it is shown untranslated. */
	language: string;
	/** Every configured language the page exists in, in the order they were configured. */
	translations: string[];
}

/** An address with no page. */
export interface PageMissing {
	kind: "missing";
	/** The page or category description looked for; `null` for an address neither can have. */
	slug: string | null;
	language: string;
	/** Configured languages a page at this address does exist in. */
	translations: string[];
}

/** An address that leads to another one. */
export interface PageMoved {
	kind: "redirect";
	/** A path, without the query of the request. */
	location: string;
	/** Whether the address will always lead there; a language may be configured later. */
	permanent: boolean;
}

/** The list of every page. */
export interface IndexFound {
	kind: "index";
	language: string;
}

/** The search, whatever is looked for. */
export interface SearchFound {
	kind: "search";
	language: string;
}

/** A category with pages, or with a description. */
export interface CategoryFound {
	kind: "category";
	/** As in the fallback language. */
	name: string;
	/** Its description in the interface's language or else in the fallback; `null` for one nobody wrote. */
	page: Page | null;
	language: string;
	/** Every configured language the category answers in, in the order they were configured. */
	translations: string[];
}

/** The pages that link to one. */
export interface LinksFound {
	kind: "links";
	/** The page the others link to. */
	page: Page;
	language: string;
	/** Every configured language the page exists in, in the order they were configured. */
	translations: string[];
}

/** Any page, chosen again on every request. */
export interface RandomFound {
	kind: "random";
	language: string;
}

/** A screen under the tools' prefix. */
export type ToolFound = IndexFound | SearchFound | CategoryFound | LinksFound | RandomFound;

/** What an address answers. */
export type Resolution = PageFound | ToolFound | PageMissing | PageMoved;

/** What {@link resolve} reads beyond the path. */
export interface ResolveOptions {
	source: WikiSource;
	addresses: Addresses;
	/** The language served without a prefix. */
	fallback: string;
	/** The codes served under a prefix. */
	translations: string[];
}

/** The configured languages a page exists in, ordered as configured whatever the source answers. */
export async function translationsOf(
	slug: string,
	options: ResolveOptions,
): Promise<Result<string[], WikiSourceError>> {
	let found = await options.source.pages.translations(slug);
	if (isFailure(found)) return found;

	let configured = [options.fallback, ...options.translations];
	return success(configured.filter((code) => found.data.includes(code)));
}

/** The address of the page that a name which is no address stands for, or `null` when no page goes by it. */
export async function followName(
	name: string,
	language: string,
	options: ResolveOptions,
): Promise<Result<string | null, WikiSourceError>> {
	let named = await options.source.pages.existing([name], language);
	if (isFailure(named)) return named;

	let page = named.data.get(name);
	if (page === undefined || page.slug === name) return success(null);
	return success(page.slug);
}
