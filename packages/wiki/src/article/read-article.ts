/**
 * Reads everything a page is written in, its text, its infobox and its "other uses" line, before anything is
 * asked of the source. Drawing a page and checking a wiki start from the same reading, so the checker reports
 * exactly what would keep a page from being shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { WikiTag } from "../contracts.js";
import type { Page } from "../types.js";

import { WikiContentError } from "../errors.js";

import type { ListRequest } from "./lists.js";

import { parseInline, parseText } from "./parse.js";

/** A page's Markdown as trees, and what they ask of the source. */
export interface ReadPage {
	document: Markdown.Document;
	/** Every line of Markdown outside the text, by its source. */
	values: Map<string, Markdown.Inline[]>;
	/** The pages links and tags name, as written. */
	targets: Set<string>;
	/** The lists the text shows. */
	lists: ListRequest[];
}

/** The words of the interface a page's tree carries. */
export interface ReadOptions {
	/** Describes the button of a sortable column, with `{column}` where its name goes. */
	sortLabel?: string;
}

/**
 * @param page - The page to read
 * @param tags - Every tag a page may use
 * @param options - Words for the parts a script completes
 * @returns The page's trees, or an error naming the page and what to correct
 */
export function readArticle(
	page: Page,
	tags: Record<string, WikiTag>,
	options: ReadOptions = {},
): Result<ReadPage, WikiContentError> {
	let body = parseText(page.body, tags, options);
	if (isFailure(body)) return failure(contentError(page, "text", body.error));

	let rows = page.infobox?.groups.flatMap((group) => group.rows) ?? [];
	let sources = [...body.data.values, ...rows.map((row) => row.value), page.see].filter(
		(value) => typeof value === "string",
	);

	let targets = new Set(body.data.targets);
	let values = new Map<string, Markdown.Inline[]>();
	for (let source of new Set(sources)) {
		let value = parseInline(source, tags);
		if (isFailure(value)) return failure(contentError(page, `"${source}"`, value.error));
		values.set(source, value.data.node.children);
		for (let target of value.data.targets) targets.add(target);
	}

	return success({ document: body.data.node, values, targets, lists: body.data.lists });
}

/** Names the page and the line of its text to correct, with the reasons a tag's attributes failed. */
export function contentError(
	page: Pick<Page, "slug" | "language">,
	place: string,
	error: Markdown.ParseError | Markdown.WalkError,
): WikiContentError {
	let line =
		place === "text" && error.position
			? `, line ${error.position.start.line} of its text`
			: ` in ${place}`;
	let issues = "issues" in error && error.issues ? error.issues.map((issue) => issue.message) : [];
	let reason = [error.message, ...issues].join(": ");
	return new WikiContentError(`${page.slug} (${page.language})${line}: ${reason}`, {
		cause: error,
		page: { slug: page.slug, language: page.language },
	});
}
