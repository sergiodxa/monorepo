/**
 * Decides what an address of the wiki answers: a page, the way to one, or nothing. It reads only the path,
 * so an address answers the same for every reader and one cached copy serves them all.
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

/** The first segment kept for the wiki's tools, so that a page may be called "Search". */
const RESERVED_SEGMENT = "-";

/** A language subtag, with any script or region after it. */
const LANGUAGE_TAG = /^([a-z]{2,3})(-[a-z0-9]{2,8})*$/i;

/** Knows every language by its code, to tell `/pt/caves` from a folder called `ai`. */
const LANGUAGE_NAMES = new Intl.DisplayNames("en", { type: "language", fallback: "none" });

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
	/** `null` for an address no page can have. */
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

/** What an address answers. */
export type Resolution = PageFound | PageMissing | PageMoved;

/** What {@link resolve} reads beyond the path. */
export interface ResolveOptions {
	source: WikiSource;
	addresses: Addresses;
	/** The language served without a prefix. */
	fallback: string;
	/** The codes served under a prefix. */
	translations: string[];
}

/**
 * @param addresses - The wiki's links
 * @param slug - The page's address below the base
 * @param language - The language of the link
 * @returns The page's one address, which for the home page is the wiki's root
 */
export function addressOf(addresses: Addresses, slug: string, language: string): string {
	return slug === HOME_SLUG ? addresses.home(language) : addresses.page(slug, language);
}

/** Reads the segments of a path, or `null` when one is wrongly encoded or hides a slash. */
function decodeSegments(segments: string[]): string[] | null {
	try {
		let decoded = segments.map(decodeURIComponent);
		return decoded.some((segment) => segment.includes("/")) ? null : decoded;
	} catch {
		return null;
	}
}

/** Whether a segment is the code of a language that exists, configured or not. */
function namesLanguage(segment: string): boolean {
	let subtag = LANGUAGE_TAG.exec(segment)?.[1];
	return subtag !== undefined && LANGUAGE_NAMES.of(subtag.toLowerCase()) !== undefined;
}

/** The configured languages a page exists in, ordered as configured whatever the source answers. */
async function translationsOf(
	slug: string,
	options: ResolveOptions,
): Promise<Result<string[], WikiSourceError>> {
	let found = await options.source.pages.translations(slug);
	if (isFailure(found)) return found;

	let configured = [options.fallback, ...options.translations];
	return success(configured.filter((code) => found.data.includes(code)));
}

/** Where a name that is no page's address leads, or `null` when no page goes by it. */
async function followName(
	name: string,
	language: string,
	options: ResolveOptions,
): Promise<Result<string | null, WikiSourceError>> {
	let named = await options.source.pages.existing([name], language);
	if (isFailure(named)) return named;

	let page = named.data.get(name);
	if (page === undefined || page.slug === name) return success(null);
	return success(addressOf(options.addresses, page.slug, language));
}

/** Where an address under a language the wiki lacks leads, or `null` when its page does not exist. */
async function dropLanguage(
	segments: string[],
	options: ResolveOptions,
): Promise<Result<string | null, WikiSourceError>> {
	let [first, ...rest] = segments;
	if (first === undefined || !namesLanguage(first) || rest[0] === RESERVED_SEGMENT) {
		return success(null);
	}

	let slug = rest.join("/") || HOME_SLUG;
	let translations = await translationsOf(slug, options);
	if (isFailure(translations)) return translations;
	if (translations.data.includes(options.fallback)) {
		return success(addressOf(options.addresses, slug, options.fallback));
	}

	return await followName(slug, options.fallback, options);
}

/**
 * Applies the wiki's address rules in order: one spelling per address, configured languages, the page or
 * its fallback text, other names of a page, and last a language the wiki does not have.
 *
 * @param pathname - The request's path as received, base included and still encoded
 * @param options - The source to look pages up in and the languages it is written in
 * @returns What to answer, or the failure of the source
 * @example await resolve("/wiki/es/caves", { source, addresses, fallback: "en", translations: ["es"] })
 */
export async function resolve(
	pathname: string,
	options: ResolveOptions,
): Promise<Result<Resolution, WikiSourceError>> {
	let { addresses, fallback, source } = options;

	let parts = pathname.split("/").filter((part) => part !== "");
	let clean = `/${parts.join("/")}`;
	if (pathname !== clean) return success({ kind: "redirect", location: clean, permanent: true });

	let depth = addresses.base.split("/").length - 1;
	let segments = decodeSegments(parts.slice(depth));
	if (segments === null) {
		return success({ kind: "missing", slug: null, language: fallback, translations: [] });
	}

	let first = segments[0]?.toLowerCase();
	let prefix = options.translations.find((code) => code.toLowerCase() === first);
	if (prefix !== undefined && prefix !== segments[0]) {
		let location = [addresses.home(prefix), ...parts.slice(depth + 1)].join("/");
		return success({ kind: "redirect", location, permanent: true });
	}

	let language = prefix ?? fallback;
	let below = prefix === undefined ? segments : segments.slice(1);
	if (below[0] === RESERVED_SEGMENT) {
		return success({ kind: "missing", slug: null, language, translations: [] });
	}

	let slug = below.join("/") || HOME_SLUG;
	if (below.length > 0 && slug === HOME_SLUG) {
		return success({ kind: "redirect", location: addresses.home(language), permanent: true });
	}

	let translations = await translationsOf(slug, options);
	if (isFailure(translations)) return translations;

	let shown = [language, fallback].find((code) => translations.data.includes(code));
	if (shown !== undefined) {
		let page = await source.pages.find(slug, shown);
		if (isFailure(page)) return page;
		if (page.data !== null) {
			return success({
				kind: "page",
				page: page.data,
				language,
				translations: translations.data,
			});
		}
	}

	let named = await followName(slug, language, options);
	if (isFailure(named)) return named;
	if (named.data !== null) {
		return success({ kind: "redirect", location: named.data, permanent: true });
	}

	if (prefix === undefined) {
		let known = await dropLanguage(segments, options);
		if (isFailure(known)) return known;
		if (known.data !== null) {
			return success({ kind: "redirect", location: known.data, permanent: false });
		}
	}

	return success({
		kind: "missing",
		slug,
		language,
		translations: translations.data.filter((code) => code !== shown),
	});
}
