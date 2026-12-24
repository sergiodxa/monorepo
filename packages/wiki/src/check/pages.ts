/**
 * Checks what pages say: that each can be shown, that their names and addresses are their own, and that what
 * they link to and list exists.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ListRequest } from "../article/lists.js";
import type { WikiOptions } from "../contracts.js";
import type { WikiSourceError } from "../errors.js";
import type { Page } from "../types.js";

import { TOOLS_SEGMENT } from "../addresses.js";
import { questionsOf, visibleRow } from "../article/lists.js";
import { readArticle } from "../article/read-article.js";
import { joinTags } from "../article/tags/index.js";
import { categoryPageSlug } from "../source/category-titles.js";
import { nameKey } from "../source/from-pages.js";
import { unfilled } from "../source/text-filler.js";

import type { WikiProblem } from "./problems.js";

import { problem } from "./problems.js";

/** The names pages are listed by, and the pages each was found in. */
type Uses = Map<string, { name: string; pages: Page[] }>;

/**
 * @param pages - Every page in every language
 * @param options - What the wiki is configured with
 * @returns The problems of the pages, or the failure of the source that resolves their links
 */
export async function checkPages(
	pages: readonly Page[],
	options: WikiOptions,
): Promise<Result<WikiProblem[], WikiSourceError>> {
	let tags = joinTags(options.tags ?? {});
	let problems = [...addresses(pages, options), ...duplicates(pages), ...unfilledTexts(pages)];

	let links = new Map<string, Uses>();
	let lists: { page: Page; list: ListRequest }[] = [];
	for (let page of pages) {
		let read = readArticle(page, tags);
		if (isFailure(read)) {
			problems.push(
				problem("invalid-page", read.error.message, { subject: page.slug, pages: [page] }),
			);
			continue;
		}
		let uses = links.get(page.language) ?? new Map();
		links.set(page.language, uses);
		for (let target of read.data.targets) use(uses, target, page);
		for (let list of read.data.lists) lists.push({ page, list });
	}

	let broken = await brokenLinks(links, options);
	if (isFailure(broken)) return broken;

	problems.push(
		...broken.data,
		...checkLists(pages, lists),
		...missingTranslations(pages, options),
	);
	return success(problems);
}

/** Whether a page describes one of the wiki's own screens rather than being an article. */
export function isArticle(page: Page): boolean {
	return !page.slug.startsWith(`${TOOLS_SEGMENT}/`) && page.slug !== TOOLS_SEGMENT;
}

/** Notes that a page uses a name, however it spells it. */
function use(uses: Uses, name: string, page: Page): void {
	let known = uses.get(nameKey(name)) ?? { name, pages: [] };
	uses.set(nameKey(name), known);
	if (!known.pages.includes(page)) known.pages.push(page);
}

/** Pages nobody reaches, because the wiki reads their address as something else. */
function addresses(
	pages: readonly Page[],
	{ language, translations = [] }: WikiOptions,
): WikiProblem[] {
	let prefixes = translations.map(({ code }) => code);
	let codes = [language.code, ...prefixes];
	let categories = new Set(pages.flatMap((page) => page.categories));

	return pages.flatMap((page): WikiProblem[] => {
		let about = { subject: page.slug, pages: [page] };
		if (!codes.includes(page.language)) {
			return [
				problem(
					"unknown-language",
					`"${page.slug}" is written in "${page.language}", which the wiki is not configured with; add it to "translations"`,
					about,
				),
			];
		}

		let [first = ""] = page.slug.split("/");
		let prefix = prefixes.find((code) => code.toLowerCase() === first.toLowerCase());
		if (prefix !== undefined) {
			return [
				problem(
					"reserved-name",
					`"${page.slug}" (${page.language}) is in a folder named as the language "${prefix}", whose pages answer there; rename the folder, or add "${prefix}" to the languages of the source`,
					about,
				),
			];
		}

		if (isArticle(page)) return [];
		let name = page.slug.slice(categoryPageSlug("").length);
		if (!page.slug.startsWith(categoryPageSlug("")) || name === "") {
			return [
				problem(
					"reserved-name",
					`"${page.slug}" (${page.language}) is below "${TOOLS_SEGMENT}", which holds only the descriptions of categories, as "${categoryPageSlug("Name")}"`,
					about,
				),
			];
		}
		if (categories.has(name)) return [];
		return [
			problem("unknown-category", `"${page.slug}" describes "${name}", which no page is in`, {
				subject: name,
				pages: [page],
			}),
		];
	});
}

/** Titles and aliases that several pages of a language claim. */
function duplicates(pages: readonly Page[]): WikiProblem[] {
	let languages = new Map<string, Uses>();
	for (let page of pages.filter(isArticle)) {
		let uses = languages.get(page.language) ?? new Map();
		languages.set(page.language, uses);
		for (let name of [page.title, ...page.aliases]) use(uses, name, page);
	}
	return Array.from(languages).flatMap(([language, uses]) =>
		Array.from(uses.values())
			.filter((each) => each.pages.length > 1)
			.map(({ name, pages: claiming }) =>
				problem(
					"duplicate-name",
					`"${name}" (${language}) names ${claiming.length} pages, and links to it lead to only one: ${claiming.map((page) => page.slug).join(", ")}`,
					{ subject: name, pages: claiming },
				),
			),
	);
}

/** The placeholders left in texts and infoboxes, each once with every page it is in. */
function unfilledTexts(pages: readonly Page[]): WikiProblem[] {
	let uses: Uses = new Map();
	for (let page of pages) {
		let rows = page.infobox?.groups.flatMap((group) => group.rows) ?? [];
		for (let text of [page.title, page.body, ...rows.map((row) => String(row.value))]) {
			for (let placeholder of unfilled(text)) use(uses, placeholder, page);
		}
	}
	return Array.from(uses.values(), ({ name, pages: used }) =>
		problem("unfilled-text", `Nothing answers "${name}", so readers see it as it is written`, {
			subject: name,
			pages: used,
		}),
	);
}

/** The names no page goes by, each once with every page that uses it. */
async function brokenLinks(
	links: Map<string, Uses>,
	{ source }: WikiOptions,
): Promise<Result<WikiProblem[], WikiSourceError>> {
	let broken: Uses = new Map();
	for (let [language, uses] of links) {
		let targets = Array.from(uses.values(), ({ name }) => name);
		if (targets.length === 0) continue;
		let found = await source.pages.existing(targets, language);
		if (isFailure(found)) return found;
		for (let { name, pages } of uses.values()) {
			if (found.data.has(name)) continue;
			for (let page of pages) use(broken, name, page);
		}
	}
	return success(
		Array.from(broken.values(), ({ name, pages }) =>
			problem("broken-link", `"${name}" has no page`, { subject: name, pages }),
		),
	);
}

/** Lists that show nothing, and groups nobody is in. */
function checkLists(
	pages: readonly Page[],
	lists: { page: Page; list: ListRequest }[],
): WikiProblem[] {
	let articles = pages.filter(isArticle);
	let known = new Set(articles.flatMap((page) => page.categories));
	let unknown: Uses = new Map();
	let empty: Uses = new Map();
	let columns: Uses = new Map();

	for (let page of articles) {
		if (page.group !== undefined && !known.has(page.group)) use(unknown, page.group, page);
	}
	for (let { page, list } of lists) {
		for (let categories of questionsOf(list)) {
			let missing = categories.filter((name) => !known.has(name));
			for (let name of missing) use(unknown, name, page);
			if (missing.length > 0) continue;

			let listed = articles.filter((each) =>
				categories.every((name) => each.categories.includes(name)),
			);
			if (listed.length === 0) use(empty, categories.join(" + "), page);
			if (list.tag !== "page-list" || listed.length === 0) continue;
			for (let column of list.columns) {
				if (listed.some((each) => visibleRow(each, column))) continue;
				use(columns, column, page);
			}
		}
	}

	return [
		...Array.from(unknown.values(), ({ name, pages: used }) =>
			problem("unknown-category", `No page is in the category "${name}"`, {
				subject: name,
				pages: used,
			}),
		),
		...Array.from(empty.values(), ({ name, pages: used }) =>
			problem("empty-list", `No page is in every category of the list "${name}"`, {
				subject: name,
				pages: used,
			}),
		),
		...Array.from(columns.values(), ({ name, pages: used }) =>
			problem("unknown-column", `No listed page has a row to show with the id "${name}"`, {
				subject: name,
				pages: used,
			}),
		),
	];
}

/** The pages each language lacks, in one problem per language since a new one lacks most. */
function missingTranslations(
	pages: readonly Page[],
	{ language, translations = [] }: WikiOptions,
): WikiProblem[] {
	let written = new Map<string, Page[]>();
	for (let page of pages) written.set(page.slug, [...(written.get(page.slug) ?? []), page]);

	return [language, ...translations].flatMap(({ code }) => {
		let missing = Array.from(written.values()).flatMap((versions) =>
			versions.some((page) => page.language === code) ? [] : versions.slice(0, 1),
		);
		if (missing.length === 0) return [];
		let count = missing.length === 1 ? "1 page has" : `${missing.length} pages have`;
		return [
			problem("missing-translation", `${count} no text in "${code}"`, {
				subject: code,
				pages: missing,
			}),
		];
	});
}
