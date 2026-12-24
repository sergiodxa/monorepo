/**
 * Checks what an app configures against the pages there are: its menu, its navigation boxes and the ids of
 * its own that should have a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WikiOptions } from "../contracts.js";
import type { WikiSourceError } from "../errors.js";
import type { Page } from "../types.js";

import { questionsOf } from "../article/lists.js";

import type { WikiProblem } from "./problems.js";

import { isArticle } from "./pages.js";
import { problem } from "./problems.js";

/**
 * @param pages - Every page in every language
 * @param options - What the wiki is configured with
 * @param ids - What the app's code knows and pages should cover
 * @returns The problems of the configuration, or the failure of the source that resolves names
 */
export async function checkConfiguration(
	pages: readonly Page[],
	{ language, menu = [], navBoxes = {}, source }: WikiOptions,
	ids: readonly string[],
): Promise<Result<WikiProblem[], WikiSourceError>> {
	let problems = checkNavBoxes(pages, navBoxes);

	let names = [...new Set([...menu, ...ids])];
	if (names.length === 0) return success(problems);
	let found = await source.pages.existing(names, language.code);
	if (isFailure(found)) return found;

	for (let name of new Set(menu)) {
		if (found.data.has(name)) continue;
		problems.push(
			problem(
				"unknown-menu-page",
				`The menu names "${name}", which has no page, so it is left out`,
				{
					subject: name,
				},
			),
		);
	}

	let lastParts = new Set(
		pages.filter(isArticle).map((page) => page.slug.slice(page.slug.lastIndexOf("/") + 1)),
	);
	for (let id of new Set(ids)) {
		if (found.data.has(id) || lastParts.has(id)) continue;
		problems.push(problem("uncovered-id", `No page is about "${id}"`, { subject: id }));
	}
	return success(problems);
}

/** The categories of the configured boxes that no page is in, and the rows that would be empty. */
function checkNavBoxes(
	pages: readonly Page[],
	navBoxes: NonNullable<WikiOptions["navBoxes"]>,
): WikiProblem[] {
	let articles = pages.filter(isArticle);
	let known = new Set(articles.flatMap((page) => page.categories));

	return Object.entries(navBoxes).flatMap(([category, box]) => {
		let missing = [category, ...(box.groups ?? [])].filter((name) => !known.has(name));
		let empty = questionsOf({ ...box, tag: "nav-box", category }).filter(
			(names) =>
				names.every((name) => known.has(name)) &&
				!articles.some((page) => names.every((name) => page.categories.includes(name))),
		);
		return [
			...missing.map((name) =>
				problem(
					"unknown-category",
					`The navigation box of "${category}" names the category "${name}", which no page is in`,
					{ subject: name },
				),
			),
			...empty.map((names) =>
				problem(
					"empty-list",
					`The navigation box of "${category}" has a row for "${names[0]}", but no page is in both`,
					{ subject: names.join(" + ") },
				),
			),
		];
	});
}
