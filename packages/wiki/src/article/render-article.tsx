/**
 * Turns a page into what a template places: its text, infobox and "other uses" line, with every wiki
 * link of the three resolved by one question to the source, and the contents and description that
 * surround them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { Markdown } from "@sdxc/markdown";
import type { MarkdownComponent } from "@sdxc/markdown/remix";

import { Markdown as MarkdownTree } from "@sdxc/markdown";
import { toPlainText } from "@sdxc/markdown/plain";
import { toRemix } from "@sdxc/markdown/remix";
import { failure, isFailure, success } from "@sdxc/result";

import type { ArticleContext, ArticleFact, RenderArticle, WikiTag } from "../contracts.js";
import type { Page, PageSummary } from "../types.js";

import { WikiContentError } from "../errors.js";

import { outline } from "./outline.js";
import { parseInline, parseText } from "./parse.js";
import { ArticleScope } from "./scope.js";
import { joinTags } from "./tags/index.js";
import { Infobox } from "./tags/infobox.js";
import { WikiLink } from "./tags/links.js";

/**
 * Renders a page. It fails when the page's Markdown is invalid, naming the page and where, and when
 * the source cannot say which pages exist.
 *
 * @param page - The page, in the interface's language or shown untranslated
 * @param context - The source, addresses, language and tags of the wiki
 * @returns The parts of the article a template places
 */
export const renderArticle: RenderArticle = async (page, context) => {
	let tags = joinTags(context.tags);

	let body = parseText(page.body, tags);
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

	let pages = await linkedPages([...targets], context);
	if (isFailure(pages)) return pages;

	let outlined = outline(body.data.node, {
		spoilerLabel: context.translate("spoiler.label"),
		title: (target) => pages.data.get(target)?.title ?? target,
	});
	if (isFailure(outlined)) return failure(contentError(page, "text", outlined.error));

	let components = articleComponents(tags);
	let numbers = new Intl.NumberFormat(page.language);
	let scope: ArticleScope.Context = {
		translate: context.translate,
		link(target) {
			let found = pages.data.get(target) ?? null;
			let slug = found?.slug ?? missingSlug(target);
			return { href: context.addresses.page(slug, context.language), page: found };
		},
		inline(value) {
			if (typeof value === "number") return numbers.format(value);
			return (values.get(value) ?? []).map((node) => toRemix(node, { components }));
		},
	};

	let lang = page.language === context.language ? undefined : page.language;
	let { document, contents, description } = outlined.data;

	return success({
		content: (
			<ArticleScope value={scope}>{toRemix(document, { components, unstyled: true })}</ArticleScope>
		),
		infobox: page.infobox ? (
			<ArticleScope value={scope}>
				<Infobox {...page.infobox} title={page.title} lang={lang} />
			</ArticleScope>
		) : null,
		see: page.see ? (
			<ArticleScope value={scope}>
				<div role="note">
					{context.translate("page.see")}{" "}
					<span lang={lang}>{scope.inline(page.see) as RemixNode}</span>
				</div>
			</ArticleScope>
		) : null,
		facts: factsOf(page, (value) =>
			typeof value === "number" ? numbers.format(value) : plainText(values.get(value) ?? []),
		),
		contents,
		navBoxes: null,
		description,
	});
};

/** The highlighted rows no spoiler covers. */
function factsOf(page: Page, print: (value: string | number) => string): ArticleFact[] {
	let groups = page.infobox?.groups.filter((group) => !group.spoiler) ?? [];
	return groups
		.flatMap((group) => group.rows)
		.filter((row) => row.highlight && !row.spoiler)
		.map((row) => ({ id: row.id, label: row.label, value: print(row.value) }));
}

/** A value as a reader hears it, each wiki link as its label and anything inside a spoiler left out. */
function plainText(nodes: Markdown.Inline[]): string {
	return nodes
		.map((node) => {
			let told = MarkdownTree.walk(node, {
				crossReference({ fields, position }) {
					return { type: "text", value: String(fields.label), position };
				},
				tag({ name }) {
					return name === "spoiler" ? null : undefined;
				},
			});
			return isFailure(told) ? "" : toPlainText(told.data);
		})
		.join("")
		.trim();
}

/** Asks the source for the pages links name, which a page with no links has no need for. */
async function linkedPages(
	targets: string[],
	{ source, language }: ArticleContext,
): Promise<Awaited<ReturnType<ArticleContext["source"]["pages"]["existing"]>>> {
	if (targets.length === 0) return success(new Map<string, PageSummary>());
	return await source.pages.existing(targets, language);
}

/** What draws each tag, by name, and wiki links, by the type of their node. */
function articleComponents(tags: Record<string, WikiTag>): Record<string, MarkdownComponent> {
	let components: Record<string, MarkdownComponent> = {
		crossReference: WikiLink as MarkdownComponent,
	};
	for (let [name, tag] of Object.entries(tags)) components[name] = tag.component;
	return components;
}

/**
 * The address a missing page would have: its name in lowercase with hyphens. Empty and dot segments
 * are dropped, so no name leads out of the wiki.
 */
function missingSlug(target: string): string {
	return target
		.toLowerCase()
		.split(/[/\\]/)
		.map((segment) => segment.trim().replace(/\s+/g, "-"))
		.filter((segment) => segment !== "" && segment !== "." && segment !== "..")
		.join("/");
}

/** Names the page and the line of its text to correct, with the reasons a tag's attributes failed. */
function contentError(
	page: Page,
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
	});
}
