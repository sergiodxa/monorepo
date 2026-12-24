/**
 * The titles readers see for categories. A category keeps one name in every language, and the optional page
 * that describes it, at `-/category/<name>`, gives its title in each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WikiSourceError } from "../errors.js";
import type { PageSummary, WikiSource } from "../types.js";

import { TOOLS_SEGMENT } from "../addresses.js";

/** The address of the page that describes a category. */
export function categoryPageSlug(name: string): string {
	return `${TOOLS_SEGMENT}/category/${name}`;
}

/**
 * @param source - Where the wiki reads its pages
 * @param names - The categories, named as in the fallback language
 * @param language - The language to describe them in, before the fallback
 * @returns The page that describes each category; one nobody has described is absent
 */
export async function categoryPages(
	source: WikiSource,
	names: string[],
	language: string,
): Promise<Result<Map<string, PageSummary>, WikiSourceError>> {
	if (names.length === 0) return success(new Map<string, PageSummary>());
	let found = await source.pages.existing(names.map(categoryPageSlug), language);
	if (isFailure(found)) return found;

	let pages = new Map<string, PageSummary>();
	for (let name of names) {
		let page = found.data.get(categoryPageSlug(name));
		if (page !== undefined) pages.set(name, page);
	}
	return success(pages);
}

/**
 * @param source - Where the wiki reads its pages
 * @param names - The categories, named as in the fallback language
 * @param language - The language to title them in
 * @returns The title of each category, which is its name when nobody has described it
 */
export async function categoryTitles(
	source: WikiSource,
	names: string[],
	language: string,
): Promise<Result<Map<string, string>, WikiSourceError>> {
	let pages = await categoryPages(source, names, language);
	if (isFailure(pages)) return pages;
	return success(new Map(names.map((name) => [name, pages.data.get(name)?.title ?? name])));
}
