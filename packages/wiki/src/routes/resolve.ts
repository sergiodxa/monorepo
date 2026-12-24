/**
 * Decides what an address of the wiki answers: a page, a list, the way to one, or nothing. It reads only
 * the path, so an address answers the same for every reader and one cached copy serves them all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WikiSourceError } from "../errors.js";

import { TOOLS_SEGMENT } from "../addresses.js";

import type { Resolution, ResolveOptions } from "./lookup.js";

import { followName, HOME_SLUG, translationsOf } from "./lookup.js";
import { resolveTool } from "./resolve-tool.js";

/** A language subtag, with any script or region after it. */
const LANGUAGE_TAG = /^([a-z]{2,3})(-[a-z0-9]{2,8})*$/i;

/** Knows every language by its code, to tell `/pt/caves` from a folder called `ai`. */
const LANGUAGE_NAMES = new Intl.DisplayNames("en", { type: "language", fallback: "none" });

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

/** Where an address under a language the wiki lacks leads, or `null` when its page does not exist. */
async function dropLanguage(
	segments: string[],
	options: ResolveOptions,
): Promise<Result<string | null, WikiSourceError>> {
	let [first, ...rest] = segments;
	if (first === undefined || !namesLanguage(first)) return success(null);

	if (rest[0] === TOOLS_SEGMENT) {
		let tool = await resolveTool(rest.slice(1), options.fallback, options);
		if (isFailure(tool)) return tool;
		if (tool.data.kind === "missing") return success(null);
		if (tool.data.kind === "redirect") return success(tool.data.location);
		return success(options.addresses.page(rest.join("/"), options.fallback));
	}

	let slug = rest.join("/") || HOME_SLUG;
	let translations = await translationsOf(slug, options);
	if (isFailure(translations)) return translations;
	if (translations.data.includes(options.fallback)) {
		return success(options.addresses.page(slug, options.fallback));
	}

	let named = await followName(slug, options.fallback, options);
	if (isFailure(named)) return named;
	return success(named.data === null ? null : options.addresses.page(named.data, options.fallback));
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
	if (below[0] === TOOLS_SEGMENT) {
		return await resolveTool(below.slice(1), language, options);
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
		let location = addresses.page(named.data, language);
		return success({ kind: "redirect", location, permanent: true });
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
