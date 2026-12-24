/**
 * The pages that `page-list` and `nav-box` show. Everything a page's tags ask for is known before any of it is
 * drawn, so equal questions reach the source once and different ones go together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ArticleContext, NavBox } from "../contracts.js";
import type { WikiSourceError } from "../errors.js";
import type { InfoboxRow, PageSummary } from "../types.js";

import { categoryTitles } from "../source/category-titles.js";

/** How many pages one question asks for. */
const PART = 100;

/** How many pages a list shows at most; one with more belongs on the category's own screen. */
const LIMIT = 500;

/** A `page-list` tag. */
export interface PageListRequest {
	tag: "page-list";
	/** The pages listed are in all of them. */
	categories: string[];
	/** The ids of the infobox rows shown beside each page. */
	columns: string[];
}

/** A `nav-box` tag, or a box the wiki adds to a category's pages. */
export interface NavBoxRequest extends NavBox {
	tag: "nav-box";
	category: string;
}

/** A list some part of a page shows. */
export type ListRequest = PageListRequest | NavBoxRequest;

/** What the lists of a page were answered. */
export interface Lists {
	/** The pages in all the categories, as they are listed; empty for a question nobody asked. */
	pages(categories: string[]): PageSummary[];
	/** The category's title for the reader. */
	title(category: string): string;
}

/**
 * @param category - The attribute of a tag, which takes one name or several
 * @returns The names
 */
export function categoryNames(category: string | string[]): string[] {
	return typeof category === "string" ? [category] : category;
}

/**
 * The questions a list asks: one, or one per group of a box, whose rows hold the pages also in the box's
 * category.
 */
export function questionsOf(request: ListRequest): string[][] {
	if (request.tag === "page-list") return [request.categories];
	if (!request.groups?.length) return [[request.category]];
	return request.groups.map((group) => [group, request.category]);
}

/** Two questions are one when they name the same categories, in any order. */
function keyOf(categories: string[]): string {
	return JSON.stringify([...new Set(categories)].sort());
}

/**
 * Asks the source for every list at once. Pages marked as spoilers are left out, except the one being read,
 * whose reader already knows of it.
 *
 * @param requests - Every list the page shows
 * @param slug - The page being read
 * @param context - The source and the reader's language
 * @returns The answers, or the first failure of the source
 */
export async function loadLists(
	requests: ListRequest[],
	slug: string,
	context: Pick<ArticleContext, "source" | "language">,
): Promise<Result<Lists, WikiSourceError>> {
	let questions = new Map<string, string[]>();
	let named = new Set<string>();
	for (let request of requests) {
		for (let categories of questionsOf(request)) questions.set(keyOf(categories), categories);
		let { category, groups = [] } =
			request.tag === "nav-box" ? request : { category: request.categories[0]! };
		for (let name of [category, ...groups]) named.add(name);
	}

	let [titles, answers] = await Promise.all([
		categoryTitles(context.source, [...named], context.language),
		Promise.all(
			Array.from(questions, async ([key, categories]) => ({
				key,
				pages: await everyPage([...new Set(categories)], context),
			})),
		),
	]);
	if (isFailure(titles)) return titles;

	let found = new Map<string, PageSummary[]>();
	for (let { key, pages } of answers) {
		if (isFailure(pages)) return pages;
		found.set(
			key,
			pages.data.filter((page) => !page.spoiler || page.slug === slug),
		);
	}

	return success({
		pages: (categories) => found.get(keyOf(categories)) ?? [],
		title: (category) => titles.data.get(category) ?? category,
	});
}

/** The pages in all the categories, following the list past its first part. */
async function everyPage(
	categories: string[],
	{ source, language }: Pick<ArticleContext, "source" | "language">,
): Promise<Result<PageSummary[], WikiSourceError>> {
	let pages: PageSummary[] = [];
	let cursor: string | undefined;
	for (let asked = 0; asked < LIMIT; asked += PART) {
		let part = await source.categories.pages(categories, { language, cursor, limit: PART });
		if (isFailure(part)) return part;
		pages.push(...part.data.items);
		if (part.data.cursor === null) break;
		cursor = part.data.cursor;
	}
	return success(pages);
}

/**
 * @param page - A page of a list
 * @param id - The id of a row of its infobox
 * @returns The row, or `undefined` for a page without it or that marks it as a spoiler
 */
export function visibleRow(page: PageSummary, id: string): InfoboxRow | undefined {
	return page.infobox?.groups
		.filter((group) => !group.spoiler)
		.flatMap((group) => group.rows)
		.find((row) => row.id === id && !row.spoiler);
}

/** A row of a navigation box. */
export interface NavBoxRow {
	/** The group's category; `null` for a box with no groups. */
	category: string | null;
	pages: PageSummary[];
}

/**
 * @param box - The box to draw
 * @param lists - What the source answered
 * @param slug - The page being read
 * @returns The groups that have pages; none when the box would lead nowhere but to the page itself
 */
export function navBoxRows(
	box: NavBox & { category: string },
	lists: Pick<Lists, "pages">,
	slug: string,
): NavBoxRow[] {
	let groups = box.groups?.length ? box.groups : [null];
	let rows = groups
		.map((group) => ({
			category: group,
			pages: lists.pages(group === null ? [box.category] : [group, box.category]),
		}))
		.filter((row) => row.pages.length > 0);
	return rows.some((row) => row.pages.some((page) => page.slug !== slug)) ? rows : [];
}
