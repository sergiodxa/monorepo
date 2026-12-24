/**
 * Prepares the screens that list pages: every page, a category, what a search found and what links to a
 * page. Pages marked as spoilers are in none of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ScreenCategory, ScreenEntry, ScreenGroup } from "../contracts.js";
import type { WikiSourceError } from "../errors.js";
import type { PageSummary, SearchHit } from "../types.js";

import { categoryPages, categoryPageSlug } from "../source/category-titles.js";

import type { FrameOptions, Prepared, ScreenContext, ScreenError } from "./frame.js";
import type { ListQuery } from "./list-query.js";
import type { CategoryFound, IndexFound, LinksFound, SearchFound } from "./lookup.js";

import { groupByLetter } from "./group-by-letter.js";
import { listAddress } from "./list-query.js";
import { readPart } from "./read-part.js";

/** How many pages a part of a list holds. */
const LIST_LIMIT = 100;

/** How many a part of a search holds, whose entries take more room and whose best come first. */
const SEARCH_LIMIT = 20;

/** An address that lists pages. */
export type ListFound = IndexFound | CategoryFound | SearchFound | LinksFound;

/** What a list's screen has when it needs none of the parts that belong to one kind of list. */
const EMPTY = { article: null, articleLanguage: null, query: null, subject: null, categories: [] };

/**
 * @param context - What screens are prepared from
 * @param found - The list and the language of the interface
 * @param query - The part of the list to show, and the words a search looks for
 */
export async function prepareList(
	context: ScreenContext,
	found: ListFound,
	query: ListQuery,
): Promise<Result<Prepared, ScreenError>> {
	if (found.kind === "index") return await prepareIndex(context, found, query);
	if (found.kind === "category") return await prepareCategory(context, found, query);
	if (found.kind === "search") return await prepareSearch(context, found, query);
	return await prepareLinks(context, found, query);
}

/** Every page by letter, after every category. */
async function prepareIndex(
	context: ScreenContext,
	{ language }: IndexFound,
	query: ListQuery,
): Promise<Result<Prepared, ScreenError>> {
	let { addresses, codes, options } = context;

	function address(code: string): string {
		return addresses.index(code);
	}

	let [frame, categories, pages] = await Promise.all([
		context.frame(language, { languages: codes, address, current: null }),
		categoriesOf(context, language),
		readPart((part) => options.source.pages.list({ language, ...part }), LIST_LIMIT, query.cursor),
	]);
	if (isFailure(frame)) return frame;
	if (isFailure(categories)) return categories;
	if (isFailure(pages)) return pages;

	let title = context.translate(language)("list.index");
	return success({
		screen: {
			...frame.data,
			...EMPTY,
			template: "index",
			title,
			groups: lettersOf(context, pages.data.items, language),
			categories: categories.data,
			next: nextOf(address(language), query, pages.data.cursor),
		},
		about: {
			title,
			description: title,
			...indexed(codes, language, address, query),
		},
	});
}

/** A category's description and its pages by letter. */
async function prepareCategory(
	context: ScreenContext,
	{ language, name, page, translations }: CategoryFound,
	query: ListQuery,
): Promise<Result<Prepared, ScreenError>> {
	let { addresses, options } = context;

	function address(code: string): string {
		return addresses.category(name, code);
	}

	let [frame, pages, article] = await Promise.all([
		context.frame(language, {
			languages: translations,
			address,
			current: categoryPageSlug(name),
		}),
		readPart(
			(part) => options.source.categories.pages([name], { language, ...part }),
			LIST_LIMIT,
			query.cursor,
		),
		page === null ? success(null) : context.renderArticle(page, context.article(language)),
	]);
	if (isFailure(frame)) return frame;
	if (isFailure(pages)) return pages;
	if (isFailure(article)) return article;

	let title = page?.title ?? name;
	return success({
		screen: {
			...frame.data,
			...EMPTY,
			template: "category",
			title,
			article: article.data,
			articleLanguage: page?.language ?? null,
			groups: lettersOf(context, pages.data.items, language),
			next: nextOf(address(language), query, pages.data.cursor),
		},
		about: {
			title,
			description: article.data?.description || title,
			...indexed(translations, language, address, query),
		},
		color: page?.color,
	});
}

/** What a search found, the best first; without words, only the invitation to write some. */
async function prepareSearch(
	context: ScreenContext,
	{ language }: SearchFound,
	query: ListQuery,
): Promise<Result<Prepared, ScreenError>> {
	let { addresses, codes, options } = context;
	let { words } = query;

	function address(code: string): string {
		return listAddress(addresses.search(code), { words, cursor: null });
	}

	let [frame, hits] = await Promise.all([
		context.frame(language, { languages: codes, address, current: null }),
		words === ""
			? success({ items: [], cursor: null })
			: readPart(
					(part) => options.source.pages.search(words, { language, ...part }),
					SEARCH_LIMIT,
					query.cursor,
				),
	]);
	if (isFailure(frame)) return frame;
	if (isFailure(hits)) return hits;

	let translate = context.translate(language);
	let title =
		words === "" ? translate("search.label") : translate("search.results", { query: words });
	return success({
		screen: {
			...frame.data,
			...EMPTY,
			template: "search",
			title,
			query: words,
			groups: untitled(hits.data.items.map((hit) => entryOf(context, hit, language))),
			next: nextOf(addresses.search(language), query, hits.data.cursor),
		},
		about: { title, description: title, ...unindexed(address(language)) },
	});
}

/** The pages whose text or infobox links to one. */
async function prepareLinks(
	context: ScreenContext,
	{ language, page, translations }: LinksFound,
	query: ListQuery,
): Promise<Result<Prepared, ScreenError>> {
	let { addresses, codes, fallback, options } = context;

	function address(code: string): string {
		return addresses.links(page.slug, code);
	}

	let [frame, pages] = await Promise.all([
		context.frame(language, {
			languages: translations.includes(fallback) ? codes : translations,
			address,
			current: null,
		}),
		readPart(
			(part) => options.source.pages.linkingTo(page.slug, { language, ...part }),
			LIST_LIMIT,
			query.cursor,
		),
	]);
	if (isFailure(frame)) return frame;
	if (isFailure(pages)) return pages;

	let title = context.translate(language)("list.linksTo", { title: page.title });
	return success({
		screen: {
			...frame.data,
			...EMPTY,
			template: "links",
			title,
			subject: {
				label: page.title,
				href: addresses.page(page.slug, language),
				current: false,
			},
			groups: untitled(pages.data.items.map((item) => entryOf(context, item, language))),
			next: nextOf(address(language), query, pages.data.cursor),
		},
		about: { title, description: title, ...unindexed(address(language)) },
	});
}

/** Every category with something to list, by title. One whose description is a spoiler stays unnamed. */
async function categoriesOf(
	{ addresses, options }: ScreenContext,
	language: string,
): Promise<Result<ScreenCategory[], WikiSourceError>> {
	let listed = await options.source.categories.list(language);
	if (isFailure(listed)) return listed;
	let names = listed.data.map((category) => category.name);
	let pages = await categoryPages(options.source, names, language);
	if (isFailure(pages)) return pages;

	let { compare } = new Intl.Collator(language);
	return success(
		listed.data
			.map(({ name, count }) => ({ name, count, page: pages.data.get(name) }))
			.filter(({ count, page }) => count > 0 && !page?.spoiler)
			.sort((a, b) =>
				compare(a.page?.sort ?? a.page?.title ?? a.name, b.page?.sort ?? b.page?.title ?? b.name),
			)
			.map(({ name, count, page }) => ({
				label: page?.title ?? name,
				href: addresses.category(name, language),
				count,
			})),
	);
}

/** What an entry shows of a page, which leads to it in the interface's language. */
function entryOf(
	{ addresses }: ScreenContext,
	page: PageSummary | SearchHit,
	language: string,
): ScreenEntry {
	return {
		label: page.title,
		href: addresses.page(page.slug, language),
		icon: page.icon ?? null,
		language: page.language,
		excerpt: "excerpt" in page ? page.excerpt : null,
	};
}

/** Pages under the letter that orders them. */
function lettersOf(context: ScreenContext, pages: PageSummary[], language: string): ScreenGroup[] {
	return groupByLetter(
		pages.map((page) => ({
			entry: entryOf(context, page, language),
			order: page.sort ?? page.title,
		})),
		language,
	);
}

/** Entries with no headings; an empty list has no group. */
function untitled(entries: ScreenEntry[]): ScreenGroup[] {
	return entries.length === 0 ? [] : [{ title: null, entries }];
}

/** The address of the rest of a list, or `null` at its end. */
function nextOf(path: string, { words }: ListQuery, cursor: string | null): string | null {
	return cursor === null ? null : listAddress(path, { words, cursor });
}

/**
 * What search engines are told of a list worth finding. Only its start is: each language orders pages its
 * own way, so a later part has no counterpart in another, and names itself instead of the start.
 */
function indexed(
	translations: string[],
	language: string,
	address: FrameOptions["address"],
	query: ListQuery,
): Pick<Prepared["about"], "canonical" | "alternates" | "index"> {
	if (query.cursor !== null) return unindexed(listAddress(address(language), query));
	return {
		canonical: address(language),
		alternates: translations.map((code) => ({ language: code, href: address(code) })),
		index: true,
	};
}

/** What search engines are told of a list that is of use only to who asked for it. */
function unindexed(
	canonical: string,
): Pick<Prepared["about"], "canonical" | "alternates" | "index"> {
	return { canonical, alternates: [], index: false };
}
