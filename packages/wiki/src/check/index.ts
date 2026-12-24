/**
 * Checks a wiki before it is deployed: its pages, the links between them, its configuration and its theme.
 * It reads only what the wiki was configured with, so it runs in a test or a script, outside a Worker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WikiOptions } from "../contracts.js";
import type { Page, WikiSource } from "../types.js";

import { WikiContentError, WikiSourceError } from "../errors.js";
import { categoryPageSlug } from "../source/category-titles.js";
import { classic } from "../theme/classic.js";

import type { WikiProblem } from "./problems.js";

import { checkConfiguration } from "./configuration.js";
import { checkContrast } from "./contrast.js";
import { checkPages } from "./pages.js";
import { problem } from "./problems.js";
import { checkTheme } from "./theme.js";

export { PROBLEM_SEVERITY } from "./problems.js";
export type { WikiProblem, WikiProblemKind, WikiProblemPage } from "./problems.js";

/** What {@link checkWiki} is told beyond the wiki. */
export interface CheckWikiOptions {
	/**
	 * What the app's code knows and the wiki should cover, such as the ids of its enemies. A page covers one
	 * by its title, an alias, its address or the last part of it.
	 */
	ids?: readonly string[];
}

/**
 * Finds everything to correct in a wiki. When a page's file cannot be read, only those files, the theme and
 * its colors are reported, since the links between pages are unknown until every page is.
 *
 * @param wiki - The wiki the app configures
 * @param options - What its pages should cover
 * @returns The problems, errors first and none for a sound wiki, or a failure when the storage is down
 * @example let problems = unwrap(await checkWiki(wiki, { ids: ENEMIES.map((enemy) => enemy.id) }));
 */
export async function checkWiki(
	wiki: { readonly options: WikiOptions },
	options: CheckWikiOptions = {},
): Promise<Result<WikiProblem[], WikiSourceError>> {
	let { options: configured } = wiki;
	let theme = configured.theme ?? classic();
	let problems = checkTheme(theme, configured.components ?? {});

	let pages = await everyPage(configured);
	if (isFailure(pages)) {
		let unreadable = contentErrors(pages.error);
		if (unreadable.length === 0) return pages;
		problems.push(
			...unreadable.map((error) =>
				problem("invalid-page", error.message, {
					subject: error.page?.slug,
					pages: error.page && [error.page],
				}),
			),
			...checkContrast(theme, []),
		);
		return success(sorted(problems));
	}

	let content = await checkPages(pages.data, configured);
	if (isFailure(content)) return content;
	let configuration = await checkConfiguration(pages.data, configured, options.ids ?? []);
	if (isFailure(configuration)) return configuration;

	problems.push(...content.data, ...configuration.data, ...checkContrast(theme, pages.data));
	return success(sorted(problems));
}

/** Errors first, each kind together and in the order it was found. */
function sorted(problems: WikiProblem[]): WikiProblem[] {
	let kinds = [...new Set(problems.map((each) => each.kind))];
	return [...problems].sort(
		(a, b) =>
			Number(a.severity === "warning") - Number(b.severity === "warning") ||
			kinds.indexOf(a.kind) - kinds.indexOf(b.kind),
	);
}

/** The pages that made a source fail, one error each; none when it failed for another reason. */
function contentErrors(error: unknown): WikiContentError[] {
	if (Array.isArray(error)) return error.flatMap(contentErrors);
	if (error instanceof WikiContentError) {
		return Array.isArray(error.cause) ? contentErrors(error.cause) : [error];
	}
	return error instanceof WikiSourceError ? contentErrors(error.cause) : [];
}

/** Every page in every language, read one by one from a source that cannot answer them together. */
async function everyPage({
	language,
	translations = [],
	source,
}: WikiOptions): Promise<Result<readonly Page[], WikiSourceError>> {
	if (source.pages.all) return await source.pages.all();

	let pages: Page[] = [];
	for (let { code } of [language, ...translations]) {
		let slugs = await slugsIn(source, code);
		if (isFailure(slugs)) return slugs;
		for (let slug of slugs.data) {
			let page = await source.pages.find(slug, code);
			if (isFailure(page)) return page;
			if (page.data !== null) pages.push(page.data);
		}
	}
	return success(pages);
}

/** The addresses of the pages written in a language, and of the descriptions of its categories. */
async function slugsIn(
	{ pages, categories }: WikiSource,
	language: string,
): Promise<Result<Set<string>, WikiSourceError>> {
	let slugs = new Set<string>();
	let cursor: string | undefined;
	do {
		let part = await pages.list({ language, cursor, limit: 100 });
		if (isFailure(part)) return part;
		for (let page of part.data.items) if (page.language === language) slugs.add(page.slug);
		if (part.data.cursor === cursor) break;
		cursor = part.data.cursor ?? undefined;
	} while (cursor !== undefined);

	let named = await categories.list(language);
	if (isFailure(named)) return named;
	for (let { name } of named.data) slugs.add(categoryPageSlug(name));
	return success(slugs);
}
