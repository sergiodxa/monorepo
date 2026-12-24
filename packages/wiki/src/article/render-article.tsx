/**
 * Turns a page into what a template places: its text, infobox, "other uses" line and navigation boxes, with
 * every link and list of them asked of the source before anything is drawn, and the contents and
 * description that surround them.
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
import { gap, grid } from "@sdxc/u/layout";

import type {
	ArticleContext,
	ArticleFact,
	NavBox as NavBoxData,
	RenderArticle,
	WikiTag,
} from "../contracts.js";
import type { Page, PageSummary } from "../types.js";

import type { ListRequest, Lists, NavBoxRequest } from "./lists.js";

import { loadLists, navBoxRows, visibleRow } from "./lists.js";
import { outline } from "./outline.js";
import { parseInline } from "./parse.js";
import { contentError, readArticle } from "./read-article.js";
import { ArticleScope } from "./scope.js";
import { joinTags } from "./tags/index.js";
import { Infobox } from "./tags/infobox.js";
import { WikiLink } from "./tags/links.js";
import { NavBox } from "./tags/nav-box.js";
import { COLUMN } from "./tags/sortable.js";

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
	let { translate, language, addresses } = context;

	let read = readArticle(page, tags, {
		sortLabel: translate("sortable.sort", { column: COLUMN }),
	});
	if (isFailure(read)) return read;
	let { document: text, values, targets, lists: placed } = read.data;

	let boxes = navBoxesOf(page, placed, context.navBoxes);
	let [linked, lists] = await Promise.all([
		linkedPages([...targets], context),
		loadLists([...placed, ...boxes], page.slug, context),
	]);
	if (isFailure(linked)) return linked;
	if (isFailure(lists)) return lists;
	let pages = linked.data;

	let listed = listedValues(placed, lists.data, tags);
	for (let [source, value] of listed.values) values.set(source, value);
	let later = await linkedPages(
		listed.targets.filter((target) => !targets.has(target)),
		context,
	);
	if (isFailure(later)) return later;
	for (let [target, found] of later.data) pages.set(target, found);

	let outlined = outline(text, {
		spoilerLabel: translate("spoiler.label"),
		title: (target) => pages.get(target)?.title ?? target,
	});
	if (isFailure(outlined)) return failure(contentError(page, "text", outlined.error));

	let components = articleComponents(tags);
	let numbers = new Intl.NumberFormat(page.language);
	let scope: ArticleScope.Context = {
		translate,
		language,
		slug: page.slug,
		address: (slug) => addresses.page(slug, language),
		link(target) {
			let found = pages.get(target) ?? null;
			let slug = found?.slug ?? missingSlug(target);
			return { href: addresses.page(slug, language), page: found };
		},
		inline(value) {
			if (typeof value === "number") return numbers.format(value);
			return (values.get(value) ?? []).map((node) => toRemix(node, { components }));
		},
		pages: (categories) => lists.data.pages(categories),
		category: (name) => ({
			title: lists.data.title(name),
			href: addresses.category(name, language),
		}),
	};

	let lang = page.language === language ? undefined : page.language;
	let { document, contents, description } = outlined.data;
	let ending = boxes.filter((box) => navBoxRows(box, lists.data, page.slug).length > 0);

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
					{translate("page.see")} <span lang={lang}>{scope.inline(page.see) as RemixNode}</span>
				</div>
			</ArticleScope>
		) : null,
		facts: factsOf(page, (value) =>
			typeof value === "number" ? numbers.format(value) : plainText(values.get(value) ?? []),
		),
		contents,
		navBoxes:
			ending.length > 0 ? (
				<ArticleScope value={scope}>
					<div mix={[grid(), gap(4)]}>
						{ending.map(({ category, title, groups }) => (
							<NavBox key={category} category={category} title={title} groups={groups} />
						))}
					</div>
				</ArticleScope>
			) : null,
		description,
	});
};

/** The boxes a page's categories end it with, except those its text already places. */
function navBoxesOf(
	page: Page,
	placed: ListRequest[],
	navBoxes: Record<string, NavBoxData>,
): NavBoxRequest[] {
	let shown = new Set(placed.map((list) => (list.tag === "nav-box" ? list.category : null)));
	return [...new Set(page.categories)]
		.filter((category) => Object.hasOwn(navBoxes, category) && !shown.has(category))
		.map((category) => ({ ...navBoxes[category], tag: "nav-box", category }));
}

/**
 * The values the tables of a page show, read as their own pages read them. One that is invalid is left out,
 * since the page it belongs to is where it is reported.
 */
function listedValues(
	placed: ListRequest[],
	lists: Lists,
	tags: Record<string, WikiTag>,
): { values: Map<string, Markdown.Inline[]>; targets: string[] } {
	let values = new Map<string, Markdown.Inline[]>();
	let targets = new Set<string>();
	for (let list of placed) {
		if (list.tag !== "page-list" || list.columns.length === 0) continue;
		for (let page of lists.pages(list.categories)) {
			for (let column of list.columns) {
				let source = visibleRow(page, column)?.value;
				if (typeof source !== "string" || values.has(source)) continue;
				let value = parseInline(source, tags);
				if (isFailure(value)) continue;
				values.set(source, value.data.node.children);
				for (let target of value.data.targets) targets.add(target);
			}
		}
	}
	return { values, targets: [...targets] };
}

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
