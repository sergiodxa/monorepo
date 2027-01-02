/**
 * The passes every long-form page runs its parsed markdown through, and the traversals
 * that read the result. The counted holes are filled first; the anchors, the diagrams,
 * the math, the syntax painting and — for a package README — the link rewriting follow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MarkdownWalkError } from "@sdxc/markdown";
import type { Result } from "@sdxc/result";

import { diagram } from "@sdxc/diagram/markdown";
import { emojis as emojiCatalog } from "@sdxc/emoji/catalog";
import { emojis as emojiVisitor } from "@sdxc/emoji/markdown";
import { highlight } from "@sdxc/highlight/markdown";
import { iife } from "@sdxc/iife";
import { Markdown } from "@sdxc/markdown";
import { toPlainText } from "@sdxc/markdown/plain";
import { headings } from "@sdxc/markdown/plugin/headings";
import { variables } from "@sdxc/markdown/plugin/variables";
import { math } from "@sdxc/math/markdown";
import { isFailure, success } from "@sdxc/result";

import { contentVariables } from "~/app/services/content-variables";
import { legacyTarget } from "~/app/services/legacy-urls";
import { pkgHref } from "~/app/services/package-sites";
import { findPackage } from "~/app/services/packages";
import { SITE_URL } from "~/config/constants";

/** Where a file in the workspace is read on GitHub, which is where a README's own links point. */
const SOURCE_BASE = "https://github.com/sergiodxa/monorepo/blob/main/";

/** Heading depths the in-page nav offers; deeper ones are detail inside a section. */
const NAVIGABLE_LEVELS = new Set([2, 3]);

/** The sections a README closes with for npm's sake, which this site frames or states elsewhere. */
const BOILERPLATE_SECTIONS = new Set(["Versioning", "License", "Author"]);

/** One entry of a page's in-page navigation. */
export interface Anchor {
	id: string;
	text: string;
	level: number;
}

/** The fragment a heading is linked to, derived from what the heading reads as. */
function slugify(text: string): string {
	return (
		text
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "") || "section"
	);
}

/**
 * Heading ids in this site's own spelling, so an anchor shared before the plugin took
 * over still lands; each walk takes a fresh visitor, so two pages never share a counter.
 */
function headingAnchors() {
	return headings({ slug: slugify });
}

/**
 * Where a README's own link lands on this site. The same file is read on npm, on
 * GitHub and here, so a link to a sibling package resolves to that package's site, a link
 * to this site stays on it at its current address, and anything else in the repository
 * resolves to the file on GitHub.
 */
function rewriteHref(href: string, directory: string): string {
	let sibling = iife(() => {
		if (href.startsWith("https://www.npmjs.com/package/@sdxc/"))
			return href.slice("https://www.npmjs.com/package/@sdxc/".length);
		if (href.startsWith("/packages/")) return href.slice("/packages/".length);
		return null;
	});

	if (sibling !== null && findPackage(sibling) !== null) return pkgHref.site(sibling);
	if (href.startsWith(`${SITE_URL}/`)) {
		let { hash, pathname, search } = new URL(href);
		return `${legacyTarget(pathname, search) ?? `${pathname}${search}`}${hash}`;
	}

	if (href.startsWith("/")) return new URL(href.slice(1), SOURCE_BASE).href;
	if (href.startsWith("./") || href.startsWith("../")) {
		return new URL(href, `${SOURCE_BASE}packages/${directory}/`).href;
	}

	return href;
}

/**
 * A page written for this site with its counted holes resolved and every heading
 * addressable — the ids the page renders, which search links to.
 *
 * @param document - The parsed page
 * @param options - The options it was parsed with, whose tags check a filled-in attribute
 * @returns The anchored page, or the walk failure with the position it stopped at
 */
export function anchorArticle(
	document: Markdown.Document,
	options: Markdown.Options,
): Result<Markdown.Document, MarkdownWalkError> {
	let filled = Markdown.walk(document, variables(contentVariables(), options));
	if (isFailure(filled)) return filled;

	return Markdown.walk(filled.data, headingAnchors());
}

/**
 * Prepares a page written for this site: anchored as `anchorArticle` anchors it,
 * ```mermaid fences drawn as diagrams, TeX turned into MathML, and every other fence
 * painted.
 */
export function prepareArticle(
	document: Markdown.Document,
	options: Markdown.Options,
): Result<Markdown.Document, MarkdownWalkError> {
	let anchored = anchorArticle(document, options);
	if (isFailure(anchored)) return anchored;

	return Markdown.walk(
		anchored.data,
		Markdown.compose(diagram, math, highlight, emojiVisitor(emojiCatalog)),
	);
}

/**
 * Drops the opening `# @sdxc/name` a README written for npm has to carry, because the
 * page already names the package above the body. A README that opens on prose instead
 * is returned untouched, and a later level-one heading is a section of the document.
 */
function withoutTitle(document: Markdown.Document): Markdown.Document {
	let [first] = document.children;
	if (first?.type !== "heading" || first.level !== 1) return document;
	return { ...document, children: document.children.slice(1) };
}

/**
 * Drops the run of sections a README ends on for npm's sake: the release scheme, the
 * licence and the author, all of which the page around the README carries instead. One
 * of those names earlier in a file titles a real section, so the scan stops above it.
 */
function withoutBoilerplateTail(document: Markdown.Document): Markdown.Document {
	let children = document.children;
	let tail = children.length;

	for (let index = children.length - 1; index >= 0; index--) {
		let node = children[index];
		if (node?.type !== "heading" || node.level !== 2) continue;
		if (!BOILERPLATE_SECTIONS.has(toPlainText(node).trim())) break;
		tail = index;
	}

	if (tail === children.length) return document;
	return { ...document, children: children.slice(0, tail) };
}

/**
 * A package's own README with the npm boilerplate trimmed off both ends and every
 * heading addressable — the ids its page renders, which search links to. The trims run
 * first, so the headings they take never take an id.
 *
 * @param document - The parsed README
 * @returns The anchored README, or the walk failure with the position it stopped at
 */
export function anchorPackageReadme(
	document: Markdown.Document,
): Result<Markdown.Document, MarkdownWalkError> {
	return Markdown.walk(withoutBoilerplateTail(withoutTitle(document)), headingAnchors());
}

/** The heading a README's API section opens with; every package README has one. */
const API_HEADING = "API";

/**
 * A package README split in two: its API section, which `/pkg/<name>/api` renders with its
 * headings raised a level, and every other section, which the package's entry page renders.
 * `api` is `null` for a README without an `## API` heading.
 */
export interface PackageReadmeParts {
	overview: Markdown.Document;
	api: Markdown.Document | null;
}

/**
 * Splits an anchored README at its `## API` section. Ids are given before the split, so a
 * heading keeps the fragment it had on the whole README, which old links still carry.
 */
function splitReadme(document: Markdown.Document): PackageReadmeParts {
	let children = document.children;
	let start = children.findIndex(
		(node) =>
			node.type === "heading" && node.level === 2 && toPlainText(node).trim() === API_HEADING,
	);
	if (start === -1) return { overview: document, api: null };

	let end = children.findIndex(
		(node, index) => index > start && node.type === "heading" && node.level <= 2,
	);
	if (end === -1) end = children.length;

	let api = children
		.slice(start + 1, end)
		.map((node) =>
			node.type === "heading" && node.level > 2
				? { ...node, level: (node.level - 1) as typeof node.level }
				: node,
		);

	return {
		overview: { ...document, children: [...children.slice(0, start), ...children.slice(end)] },
		api: { ...document, children: api },
	};
}

/** The heading ids a document renders, which a fragment link into it can name. */
function headingIds(document: Markdown.Document | null): Set<string> {
	return new Set(document ? tableOfContents(document).map((anchor) => anchor.id) : []);
}

/**
 * A package's README anchored and split into its overview and its API section, with the
 * same trims and ids its two pages render, which search links to.
 *
 * @param document - The parsed README
 * @returns Both parts, or the walk failure with the position it stopped at
 */
export function anchorPackageReadmeParts(
	document: Markdown.Document,
): Result<PackageReadmeParts, MarkdownWalkError> {
	let anchored = anchorPackageReadme(document);
	if (isFailure(anchored)) return anchored;
	return success(splitReadme(anchored.data));
}

/**
 * Prepares a package's own README for its two pages: anchored and split as
 * {@link anchorPackageReadmeParts} does, diagrams drawn, math converted and code painted, and
 * its links rewritten so a file written for npm reads as pages of this site — a fragment
 * that names a heading on the other page leads to that page.
 */
export function preparePackageReadme(
	document: Markdown.Document,
	directory: string,
): Result<PackageReadmeParts, MarkdownWalkError> {
	let parts = anchorPackageReadmeParts(document);
	if (isFailure(parts)) return parts;

	let { api, overview } = parts.data;
	let overviewIds = headingIds(overview);
	let apiIds = headingIds(api);

	let prepare = (part: Markdown.Document, elsewhere: Set<string>, elsewhereHref: string) =>
		Markdown.walk(
			part,
			Markdown.compose(diagram, math, highlight, emojiVisitor(emojiCatalog), {
				link(node: Markdown.Link) {
					let href =
						node.href.startsWith("#") && elsewhere.has(node.href.slice(1))
							? `${elsewhereHref}${node.href}`
							: rewriteHref(node.href, directory);
					if (href === node.href) return;
					return { ...node, href };
				},
			}),
		);

	let preparedOverview = prepare(overview, apiIds, pkgHref.api(directory));
	if (isFailure(preparedOverview)) return preparedOverview;
	if (api === null) return success({ overview: preparedOverview.data, api: null });

	let preparedApi = prepare(api, overviewIds, pkgHref.site(directory));
	if (isFailure(preparedApi)) return preparedApi;

	return success({ overview: preparedOverview.data, api: preparedApi.data });
}

/**
 * The headings a reader can jump to, read off a prepared document. The handler
 * returns nothing, so the walk changes not one node and serves purely as a read.
 */
export function tableOfContents(document: Markdown.Document): Anchor[] {
	let anchors: Anchor[] = [];

	Markdown.walk(document, {
		heading(node) {
			if (!NAVIGABLE_LEVELS.has(node.level)) return;
			let id = node.attributes.id;
			if (typeof id !== "string") return;
			anchors.push({ id, text: toPlainText(node), level: node.level });
		},
	});

	return anchors;
}
