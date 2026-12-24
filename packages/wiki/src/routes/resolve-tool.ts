/**
 * Decides what an address under the tools' prefix answers: a list of pages, the way to one, or nothing.
 * The segment after the prefix names the tool, and what follows it is a category or a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WikiSourceError } from "../errors.js";

import { TOOLS_SEGMENT } from "../addresses.js";
import { categoryPageSlug } from "../source/category-titles.js";
import { nameKey } from "../source/from-pages.js";

import type { Resolution, ResolveOptions } from "./lookup.js";

import { followName, translationsOf } from "./lookup.js";

/**
 * @param segments - The address after the tools' prefix, decoded
 * @param language - The language of the interface
 * @param options - The source to look categories and pages up in
 * @returns What to answer, or the failure of the source
 * @example await resolveTool(["category", "Enemies"], "es", options)
 */
export async function resolveTool(
	segments: string[],
	language: string,
	options: ResolveOptions,
): Promise<Result<Resolution, WikiSourceError>> {
	let [tool, ...rest] = segments;
	let subject = rest.join("/");

	if (subject === "") {
		if (tool === "index" || tool === "search" || tool === "random") {
			return success({ kind: tool, language });
		}
	} else {
		if (tool === "category") return await resolveCategory(subject, language, options);
		if (tool === "links") return await resolveLinks(subject, language, options);
	}

	return success({ kind: "missing", slug: null, language, translations: [] });
}

/** A category answers where it has a description or a page to list, and other spellings lead to its name. */
async function resolveCategory(
	name: string,
	language: string,
	options: ResolveOptions,
): Promise<Result<Resolution, WikiSourceError>> {
	let { addresses, fallback, source } = options;
	let slug = categoryPageSlug(name);

	let described = await translationsOf(slug, options);
	if (isFailure(described)) return described;
	let translations = await languagesOf(name, described.data, options);
	if (isFailure(translations)) return translations;

	if (translations.data.includes(language)) {
		let written = [language, fallback].find((code) => described.data.includes(code));
		let page = written === undefined ? success(null) : await source.pages.find(slug, written);
		if (isFailure(page)) return page;
		return success({
			kind: "category",
			name,
			page: page.data,
			language,
			translations: translations.data,
		});
	}

	let spelled = await spellingOf(name, language, options);
	if (isFailure(spelled)) return spelled;
	if (spelled.data !== null) {
		let location = addresses.category(spelled.data, language);
		return success({ kind: "redirect", location, permanent: true });
	}

	return success({ kind: "missing", slug, language, translations: translations.data });
}

/**
 * The configured languages a category answers in. Each language also lists what only the fallback has, so a
 * category the fallback knows is in all of them, and the others are asked only about one it does not.
 */
async function languagesOf(
	name: string,
	described: string[],
	{ fallback, source, translations }: ResolveOptions,
): Promise<Result<string[], WikiSourceError>> {
	let all = [fallback, ...translations];
	if (described.includes(fallback)) return success(all);

	let found = new Set(described);
	for (let codes of [[fallback], translations]) {
		let lists = await Promise.all(codes.map((code) => source.categories.list(code)));
		for (let [index, list] of lists.entries()) {
			if (isFailure(list)) return list;
			let code = codes[index];
			let listed = list.data.some((category) => category.name === name && category.count > 0);
			if (listed && code !== undefined) found.add(code);
		}
		if (found.has(fallback)) return success(all);
	}
	return success(all.filter((code) => found.has(code)));
}

/** The name of the category a reader wrote with other capitals or accents encoded otherwise, or `null`. */
async function spellingOf(
	name: string,
	language: string,
	{ source }: ResolveOptions,
): Promise<Result<string | null, WikiSourceError>> {
	let listed = await source.categories.list(language);
	if (isFailure(listed)) return listed;
	let same = listed.data.find(
		(category) =>
			category.count > 0 && category.name !== name && nameKey(category.name) === nameKey(name),
	);
	if (same !== undefined) return success(same.name);

	let slug = categoryPageSlug(name);
	let described = await source.pages.existing([slug], language);
	if (isFailure(described)) return described;
	let page = described.data.get(slug);
	let prefix = categoryPageSlug("");
	if (page === undefined || page.slug === slug || !page.slug.startsWith(prefix)) {
		return success(null);
	}
	return success(page.slug.slice(prefix.length));
}

/** The pages linking to one are at the page's own address, which its other names lead to. */
async function resolveLinks(
	slug: string,
	language: string,
	options: ResolveOptions,
): Promise<Result<Resolution, WikiSourceError>> {
	let { addresses, fallback, source } = options;
	if (slug.split("/")[0] === TOOLS_SEGMENT) {
		return success({ kind: "missing", slug: null, language, translations: [] });
	}

	let translations = await translationsOf(slug, options);
	if (isFailure(translations)) return translations;
	let shown = [language, fallback].find((code) => translations.data.includes(code));
	if (shown !== undefined) {
		let page = await source.pages.find(slug, shown);
		if (isFailure(page)) return page;
		if (page.data !== null) {
			return success({
				kind: "links",
				page: page.data,
				language,
				translations: translations.data,
			});
		}
	}

	let named = await followName(slug, language, options);
	if (isFailure(named)) return named;
	if (named.data !== null) {
		let location = addresses.links(named.data, language);
		return success({ kind: "redirect", location, permanent: true });
	}

	return success({ kind: "missing", slug, language, translations: translations.data });
}
