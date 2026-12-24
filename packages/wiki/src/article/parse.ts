/**
 * Reads a page's Markdown into a tree that is safe to draw. Pages may be written by anyone, so only
 * the listed HTML becomes elements, only safe URLs stay on links and images, and a tag used where it
 * cannot work is reported with its line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Markdown } from "@sdxc/markdown";
import { wiki } from "@sdxc/markdown/plugin/cross-references";
import { isFailure, success } from "@sdxc/result";

import type { WikiTag } from "../contracts.js";
import type { InfoboxImage } from "../types.js";

import { isPackageTag } from "./tags/index.js";
import { safeURL } from "./urls.js";

/** What reading a page's Markdown may report. */
type ReadError = Markdown.ParseError | Markdown.WalkError;

/** The syntax of links to other pages. */
const WIKI_LINKS = [wiki()] as const;

/** The HTML a page may write, each element with its attributes. Any other HTML shows as text. */
const HTML: NonNullable<Markdown.Options["html"]> = {
	abbr: ["title"],
	b: [],
	bdi: ["dir", "lang"],
	bdo: ["dir"],
	br: [],
	cite: [],
	code: [],
	del: [],
	dfn: [],
	em: [],
	i: ["lang"],
	ins: [],
	kbd: [],
	mark: [],
	q: [],
	s: [],
	samp: [],
	small: [],
	span: ["dir", "lang"],
	strong: [],
	sub: [],
	sup: [],
	time: ["datetime"],
	u: [],
	var: [],
	wbr: [],
	dl: [],
	dt: [],
	dd: [],
	hr: [],
	figure: [],
	figcaption: [],
};

/** Starts a value with a comment, which draws nothing and makes the whole line text of a sentence. */
const INLINE_START = "{/**/}";

/** Blocks whose children are blocks, where a tag stands on a line of its own. */
const BLOCK_PARENTS = new Set([
	"document",
	"blockquote",
	"alert",
	"listItem",
	"footnoteDefinition",
]);

/** The package's tags whose children are blocks. */
const BLOCK_TAGS = ["tab", "notice", "collapsible"] as const;

/** A tree ready to draw, and the pages it names. */
export interface ParsedText<Node> {
	node: Node;
	/** The targets of its wiki links and `item` tags, as written. */
	targets: string[];
	/** The infobox values found in `infobox` tags, which hold inline Markdown of their own. */
	values: string[];
}

/**
 * @param source - A page's Markdown
 * @param tags - Every tag a page may use
 * @returns The document, or the error naming what its author has to correct
 */
export function parseText(
	source: string,
	tags: Record<string, WikiTag>,
): Result<ParsedText<Markdown.Document>, ReadError> {
	let options = { tags, html: HTML, crossReferences: WIKI_LINKS };
	let parsed = Markdown.parse(withoutFrontmatter(source), options);
	if (isFailure(parsed)) return parsed;
	return prepare(parsed.data.document, tags);
}

/**
 * Reads a value that stands in a line, such as an infobox's, so `- 5` and `1.` are text rather than
 * lists. Only tags that fit in a line are read; any other shows as it was written.
 *
 * @param source - Inline Markdown
 * @param tags - Every tag a page may use
 * @returns The paragraph holding the value
 */
export function parseInline(
	source: string,
	tags: Record<string, WikiTag>,
): Result<ParsedText<Markdown.Paragraph>, ReadError> {
	let inline = Object.entries(tags).filter(([name, tag]) => {
		if (isPackageTag(tags, "infobox") && name === "infobox") return false;
		return (tag.content ?? "blocks") !== "blocks";
	});

	let line = INLINE_START + source.replace(/\s+/g, " ").trim();
	let options = { tags: Object.fromEntries(inline), html: HTML, crossReferences: WIKI_LINKS };
	let parsed = Markdown.parse(line, options);
	if (isFailure(parsed)) return parsed;

	let prepared = prepare(parsed.data.document, tags);
	if (isFailure(prepared)) return prepared;

	let { node, ...found } = prepared.data;
	let [paragraph] = node.children;
	if (paragraph?.type === "paragraph") return success({ ...found, node: paragraph });

	let empty: Markdown.Paragraph = {
		type: "paragraph",
		attributes: {},
		children: [],
		position: node.position,
	};
	return success({ ...found, node: empty });
}

/** Keeps a text that opens with `---` whole, since a page's frontmatter is already apart from it. */
function withoutFrontmatter(source: string): string {
	return source.startsWith("---") ? `\n${source}` : source;
}

/** Checks a parsed tree and gives the package's tags what their components draw from. */
function prepare(
	document: Markdown.Document,
	tags: Record<string, WikiTag>,
): Result<ParsedText<Markdown.Document>, ReadError> {
	let targets = new Set<string>();
	let values = new Set<string>();

	let lifted = Markdown.walk(document, {
		/** An `infobox` written over several lines arrives in a paragraph, which cannot hold a box. */
		paragraph(node) {
			if (!isPackageTag(tags, "infobox")) return undefined;
			let content = node.children.filter((child) => !isBlank(child));
			let boxes = content.filter((child) => child.type === "tag" && child.name === "infobox");
			if (boxes.length === 0) return undefined;
			if (boxes.length === content.length) return boxes as Markdown.Tag[];
			throw new Error("The <infobox> tag stands alone, with a blank line around it");
		},
	});
	if (isFailure(lifted)) return lifted;

	let checked = Markdown.walk(lifted.data, {
		crossReference(node) {
			targets.add(String(node.fields.target));
			return undefined;
		},
		image(node) {
			if (safeURL(node.src) === undefined) return node.children;
			return { ...node, attributes: { ...node.attributes, loading: "lazy" } };
		},
		heading(node) {
			if (node.attributes.class === undefined) return undefined;
			let { class: _, ...attributes } = node.attributes;
			return { ...node, attributes };
		},
		element(node) {
			refuseVariables(node);
			return undefined;
		},
		tag(node, parent) {
			refuseVariables(node);
			if (!(node.name in tags)) return undefined;

			if (node.name === "spoiler") return coverFootnotes(node);

			if (node.name === "infobox" && isPackageTag(tags, "infobox")) {
				for (let value of infoboxValues(node.attributes)) values.add(value);
				return undefined;
			}

			if (node.name === "item" && isPackageTag(tags, "item")) {
				if (typeof node.attributes.page === "string") targets.add(node.attributes.page);
				if (!standsAmongBlocks(parent, tags)) return undefined;
				return { ...node, attributes: { ...node.attributes, paragraph: true } };
			}

			if (node.name === "cards" && isPackageTag(tags, "cards")) {
				for (let page of node.attributes.pages as string[]) targets.add(page);
				return undefined;
			}

			if (node.name === "gallery" && isPackageTag(tags, "gallery")) {
				let images = galleryImages(node) as unknown as Markdown.AttributeValue;
				return { ...node, attributes: { images }, children: [] };
			}

			if (node.name === "tabs" && isPackageTag(tags, "tabs")) return selectFirstTab(node);

			if (node.name === "tab" && isPackageTag(tags, "tab")) {
				if (parent?.type === "tag" && parent.name === "tabs") return undefined;
				throw new Error("A <tab> tag goes directly inside <tabs>");
			}

			return undefined;
		},
	});
	if (isFailure(checked)) return checked;

	let safe = Markdown.walk(checked.data, {
		/** A link to a refused URL leaves its text. */
		link(node) {
			return safeURL(node.href) === undefined ? node.children : undefined;
		},
	});
	if (isFailure(safe)) return safe;

	return success({ node: safe.data, targets: [...targets], values: [...values] });
}

/** Whether a node draws nothing, so what stands beside it is alone in its paragraph. */
function isBlank(node: Markdown.Node): boolean {
	if (node.type === "text") return node.value.trim() === "";
	return node.type === "softBreak" || node.type === "hardBreak" || node.type === "comment";
}

/**
 * A tag's attributes are checked while parsing unless one holds a variable, and a wiki has none to
 * fill, so a page using one would hand its component values nobody checked.
 *
 * @throws When an attribute holds a `$variable`
 */
function refuseVariables(node: Markdown.Tag | Markdown.Element): void {
	if (Object.values(node.attributes).some(holdsVariable)) {
		throw new Error(`The <${node.name}> tag has a $variable, which wiki pages cannot use`);
	}
}

/** Whether a value is, or contains, a `$variable`. */
function holdsVariable(value: Markdown.AttributeValue): boolean {
	if (typeof value !== "object" || value === null) return false;
	if (Array.isArray(value)) return value.some(holdsVariable);
	if (value.type === "variable") return true;
	return Object.values(value as Record<string, Markdown.AttributeValue>).some(holdsVariable);
}

/**
 * Covers the footnotes written inside a spoiler. Footnotes are drawn at the end of the page, away from
 * the spoiler, where their text would be in plain sight.
 */
function coverFootnotes(spoiler: Markdown.Tag): Markdown.Tag {
	let covered = Markdown.walk(spoiler, {
		footnoteDefinition(node) {
			let children = [
				{ ...spoiler, attributes: {}, display: "block" as const, children: node.children },
			];
			return { ...node, children };
		},
	});
	return isFailure(covered) ? spoiler : covered.data;
}

/** The text values of an `infobox` tag, whose schema has already been met. */
function infoboxValues(attributes: Markdown.Attributes): string[] {
	let groups = attributes.groups as unknown as { rows: { value: string | number }[] }[];
	return groups
		.flatMap((group) => group.rows.map((row) => row.value))
		.filter((value) => typeof value === "string");
}

/** Whether a tag stands on a line of its own rather than in a sentence. */
function standsAmongBlocks(parent: Markdown.Parent | null, tags: Record<string, WikiTag>): boolean {
	if (parent === null) return false;
	if (BLOCK_PARENTS.has(parent.type)) return true;
	if (parent.type !== "tag") return false;
	if (parent.display === "block") return true;
	return BLOCK_TAGS.some((name) => name === parent.name && isPackageTag(tags, name));
}

/**
 * The images of a gallery, each title its caption.
 *
 * @throws When the tag holds anything else, which would otherwise be lost
 */
function galleryImages(gallery: Markdown.Tag): InfoboxImage[] {
	let images: InfoboxImage[] = [];

	for (let child of gallery.children) {
		let content = child.type === "paragraph" ? child.children : [child];
		for (let node of content) {
			if (isBlank(node)) continue;
			if (node.type !== "image") throw new Error("A <gallery> tag holds only images");
			if (safeURL(node.src) === undefined) continue;
			let alt = node.children.map((text) => ("value" in text ? text.value : "")).join("");
			images.push({ src: node.src, alt, ...(node.title ? { caption: node.title } : {}) });
		}
	}

	return images;
}

/**
 * Opens a set of tabs on its first one.
 *
 * @throws When the tag holds anything but tabs
 */
function selectFirstTab(tabs: Markdown.Tag): Markdown.Tag {
	let children: Markdown.Tag[] = [];
	for (let child of tabs.children) {
		if (isBlank(child)) continue;
		if (child.type !== "tag" || child.name !== "tab") {
			throw new Error("A <tabs> tag holds only <tab> tags");
		}
		let selected = children.length === 0;
		children.push(selected ? { ...child, attributes: { ...child.attributes, selected } } : child);
	}
	return { ...tabs, children: children as Markdown.Block[] };
}
