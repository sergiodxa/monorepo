/**
 * Pasted content as document blocks, and inserting blocks at the caret. HTML from another
 * page or a word processor keeps only what the document tree can hold; plain text pastes as
 * paragraphs, and an extension may read it another way, such as Markdown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Mark, Run } from "./runs.js";
import type { EditorState } from "./state.js";
import type { Textblock } from "./tree.js";

import { blocksText } from "./blocks.js";
import { deleteSelection, insertText } from "./edit.js";
import { normalizeIncoming } from "./normalize.js";
import { fromRuns, runsLength, runsOf, sliceRuns, sortMarks, withRuns } from "./runs.js";
import { caret, pointAtTextblock, settle, textblockAt, textblockIndex } from "./state.js";
import { countTextblocks, emptyParagraph, NO_POSITION, replaceAt, stripPositions } from "./tree.js";

/**
 * The part of a parsed HTML node the mapping reads. A browser's `DOMParser` output and
 * `@sdxc/html`'s parsed tree both have this shape, so the mapping runs in either.
 */
export interface PastedNode {
	nodeType: number;
	nodeValue: string | null;
	childNodes: ArrayLike<PastedNode>;
	localName?: string;
	getAttribute?(name: string): string | null;
}

/** Elements whose content is never something a person meant to paste. */
const SKIPPED = new Set([
	"script",
	"style",
	"head",
	"meta",
	"title",
	"template",
	"noscript",
	"link",
]);

/** Elements that start a block of their own, which ends any run of inline content before them. */
const BLOCKS = new Set([
	"p",
	"h1",
	"h2",
	"h3",
	"h4",
	"h5",
	"h6",
	"pre",
	"ul",
	"ol",
	"li",
	"blockquote",
	"hr",
	"div",
	"section",
	"article",
	"header",
	"footer",
	"main",
	"aside",
	"nav",
	"figure",
	"table",
	"thead",
	"tbody",
	"tfoot",
	"tr",
	"td",
	"th",
	"dl",
	"dt",
	"dd",
	"body",
	"html",
]);

/**
 * Maps parsed HTML to blocks. Headings, paragraphs, lists, task boxes, quotes, code and
 * rules map to their nodes; bold, italic, strikethrough, code, links, images and line
 * breaks to inline ones, inline styles included; anything else contributes its text.
 *
 * @param root - The parsed body, or any element holding the pasted content
 */
export function fromHTML(root: PastedNode): Markdown.Block[] {
	return readBlocks(root.childNodes);
}

/** Reads a node list into blocks, gathering inline content between blocks into paragraphs. */
function readBlocks(nodes: ArrayLike<PastedNode>): Markdown.Block[] {
	let blocks: Markdown.Block[] = [];
	let pending: Run[] = [];
	let flush = () => {
		let paragraph = paragraphOf(pending);
		if (paragraph) blocks.push(paragraph);
		pending = [];
	};
	for (let node of Array.from(nodes)) {
		let name = node.localName;
		if (name && SKIPPED.has(name)) continue;
		if (name && BLOCKS.has(name)) {
			flush();
			blocks.push(...readBlock(node, name));
		} else {
			pending.push(...readInline(node, []));
		}
	}
	flush();
	return blocks;
}

/** @returns A paragraph of `runs`, or nothing when they hold only whitespace */
function paragraphOf(runs: Run[]): Markdown.Paragraph | undefined {
	let trimmed = trimRuns(runs);
	if (trimmed.length === 0) return undefined;
	return { type: "paragraph", attributes: {}, children: fromRuns(trimmed), position: NO_POSITION };
}

/** The blocks one block-level element becomes. */
function readBlock(node: PastedNode, name: string): Markdown.Block[] {
	let heading = /^h([1-6])$/.exec(name);
	if (heading) {
		return [
			{
				type: "heading",
				level: Number(heading[1]) as Markdown.Heading["level"],
				attributes: {},
				children: fromRuns(trimRuns(readInlineChildren(node, []))),
				position: NO_POSITION,
			},
		];
	}
	switch (name) {
		case "p": {
			let paragraph = paragraphOf(readInlineChildren(node, []));
			return paragraph ? [paragraph] : [];
		}
		case "pre":
			return [codeBlock(node)];
		case "ul":
		case "ol":
			return [listOf(node, name === "ol")];
		case "blockquote": {
			let children = readBlocks(node.childNodes);
			return children.length > 0
				? [{ type: "blockquote", attributes: {}, children, position: NO_POSITION }]
				: [];
		}
		case "hr":
			return [{ type: "thematicBreak", attributes: {}, position: NO_POSITION }];
		default:
			return readBlocks(node.childNodes);
	}
}

/** A `<pre>` as a code block, its language read from a `language-*` class on it or its `<code>`. */
function codeBlock(node: PastedNode): Markdown.Code {
	let content = textOf(node).replace(/\n$/, "");
	let code: Markdown.Code = { type: "code", content, attributes: {}, position: NO_POSITION };
	let classes = [node, ...Array.from(node.childNodes)]
		.map((each) => each.getAttribute?.("class") ?? "")
		.join(" ");
	let language = /(?:^|\s)(?:language|lang)-([\w+#-]+)/.exec(classes)?.[1];
	if (language) code.language = language;
	return code;
}

/** A `<ul>` or `<ol>`, each `<li>` an item; an item opening with a checkbox is a task. */
function listOf(node: PastedNode, isOrdered: boolean): Markdown.List {
	let items: Markdown.ListItem[] = [];
	for (let child of Array.from(node.childNodes)) {
		if (child.localName !== "li") continue;
		let item: Markdown.ListItem = {
			type: "listItem",
			attributes: {},
			children: readBlocks(child.childNodes),
			position: NO_POSITION,
		};
		let box = findCheckbox(child);
		if (box) item.checked = box.getAttribute?.("checked") !== null;
		items.push(item);
	}
	let list: Markdown.List = {
		type: "list",
		ordered: isOrdered,
		tight: true,
		attributes: {},
		children: items,
		position: NO_POSITION,
	};
	if (isOrdered) list.start = Number(node.getAttribute?.("start") ?? 1) || 1;
	return list;
}

/** @returns The first checkbox inside `node`, which is how pasted task lists draw their box */
function findCheckbox(node: PastedNode): PastedNode | undefined {
	for (let child of Array.from(node.childNodes)) {
		if (child.localName === "input" && child.getAttribute?.("type") === "checkbox") return child;
		if (child.localName && !BLOCKS.has(child.localName)) {
			let nested = findCheckbox(child);
			if (nested) return nested;
		}
	}
	return undefined;
}

/** @returns The runs `node`'s children hold, each carrying `marks` */
function readInlineChildren(node: PastedNode, marks: Mark[]): Run[] {
	return Array.from(node.childNodes).flatMap((child) => readInline(child, marks));
}

/** The runs one inline node becomes, its formatting added to `marks`. */
function readInline(node: PastedNode, marks: Mark[]): Run[] {
	if (node.nodeType === 3) {
		return [{ kind: "text", text: (node.nodeValue ?? "").replace(/\s+/g, " "), marks }];
	}
	let name = node.localName;
	if (node.nodeType !== 1 || !name || SKIPPED.has(name)) return [];
	if (name === "br") {
		return [{ kind: "atom", node: { type: "hardBreak", position: NO_POSITION }, marks }];
	}
	if (name === "img") {
		let image: Markdown.Image = {
			type: "image",
			src: safeURL(node.getAttribute?.("src"), "image") ?? "",
			children: [{ type: "text", value: node.getAttribute?.("alt") ?? "", position: NO_POSITION }],
			position: NO_POSITION,
		};
		return image.src ? [{ kind: "atom", node: image, marks }] : [];
	}
	if (name === "input") return [];
	if (name === "code") {
		return [{ kind: "text", text: textOf(node), marks: sortMarks([...marks, { type: "code" }]) }];
	}
	return readInlineChildren(node, sortMarks([...marks, ...marksOf(node, name)]));
}

/**
 * The marks an inline element adds. Word processors mark formatting with inline styles
 * and wrap whole documents in a `<b style="font-weight:normal">`, so the style decides.
 */
function marksOf(node: PastedNode, name: string): Mark[] {
	let style = (node.getAttribute?.("style") ?? "").toLowerCase();
	let weight = /font-weight:\s*(\w+)/.exec(style)?.[1];
	let marks: Mark[] = [];
	let bold =
		weight !== undefined
			? weight === "bold" || weight === "bolder" || Number(weight) >= 600
			: name === "b" || name === "strong";
	if (bold) marks.push({ type: "strong" });
	if (name === "em" || name === "i" || /font-style:\s*italic/.test(style)) {
		marks.push({ type: "emphasis" });
	}
	if (name === "s" || name === "del" || name === "strike" || /line-through/.test(style)) {
		marks.push({ type: "strikethrough" });
	}
	let href = name === "a" ? safeURL(node.getAttribute?.("href"), "link") : undefined;
	if (href) marks.push({ type: "link", href });
	return marks;
}

/** Schemes a pasted link keeps; every other scheme drops the link and keeps its text. */
const LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * A pasted URL when its scheme is one a link or image may carry, decided by the URL as the
 * browser resolves it, so a tab, newline or control character inside the scheme reads as
 * `javascript:`. Relative URLs pass; images also keep inline `data:image/` sources.
 *
 * @returns The URL as pasted, or nothing when its scheme is unsafe or it is empty
 */
function safeURL(value: string | null | undefined, kind: "link" | "image"): string | undefined {
	if (!value?.trim()) return undefined;
	let url = URL.parse(value, "https://paste.invalid/");
	if (!url) return undefined;
	if (kind === "image") {
		let inline = url.protocol === "data:" && url.pathname.toLowerCase().startsWith("image/");
		return inline || url.protocol === "http:" || url.protocol === "https:" ? value : undefined;
	}
	return LINK_PROTOCOLS.has(url.protocol) ? value : undefined;
}

/** @returns The text under `node`, line breaks kept, which is what a code block holds */
function textOf(node: PastedNode): string {
	if (node.nodeType === 3) return node.nodeValue ?? "";
	if (node.localName === "br") return "\n";
	return Array.from(node.childNodes)
		.map((child) => textOf(child))
		.join("");
}

/** @returns Runs without the whitespace HTML formatting leaves at either end of a block */
function trimRuns(runs: Run[]): Run[] {
	let text = runs.map((run) => (run.kind === "text" ? run.text : "\u0000")).join("");
	let start = text.length - text.trimStart().length;
	let end = text.trimEnd().length;
	return start >= end ? [] : sliceRuns(runs, start, end);
}

/**
 * Pasted plain text as paragraphs, one per blank-line-separated chunk, each line break inside
 * a chunk kept as a hard break and each web address made a link, so the text lands as written.
 *
 * @param text - The clipboard's plain text
 */
export function fromText(text: string): Markdown.Block[] {
	return text
		.replace(/\r\n?/g, "\n")
		.split(/\n\s*\n/)
		.filter((chunk) => chunk.trim() !== "")
		.map((chunk) => ({
			type: "paragraph",
			attributes: {},
			children: chunk.split("\n").flatMap((line, index): Markdown.Inline[] => {
				let inline = linkify(line);
				return index === 0 ? inline : [{ type: "hardBreak", position: NO_POSITION }, ...inline];
			}),
			position: NO_POSITION,
		}));
}

/** An `http` or `https` address, ending before trailing sentence punctuation. */
const WEB_ADDRESS = /https?:\/\/[^\s<>]*[^\s<>.,;:!?)'"]/g;

/** One line of plain text as text runs, each web address in it a link to itself. */
function linkify(line: string): Markdown.Inline[] {
	let inline: Markdown.Inline[] = [];
	let text = (value: string): Markdown.Text => ({ type: "text", value, position: NO_POSITION });
	let last = 0;
	for (let match of line.matchAll(WEB_ADDRESS)) {
		if (match.index > last) inline.push(text(line.slice(last, match.index)));
		let href = match[0];
		inline.push({ type: "link", href, children: [text(href)], position: NO_POSITION });
		last = match.index + href.length;
	}
	if (last < line.length || inline.length === 0) inline.push(text(line.slice(last)));
	return inline;
}

/**
 * Inserts blocks at the selection. A pasted paragraph at either end joins the text around
 * the caret, so pasting one sentence never splits a paragraph; in a code block the blocks'
 * plain text is inserted instead.
 *
 * @example insertBlocks(state, fromText("one\n\ntwo"))
 */
export function insertBlocks(state: EditorState, blocks: Markdown.Block[]): EditorState {
	if (blocks.length === 0) return deleteSelection(state);
	let cleared = deleteSelection(state);
	let point = cleared.selection.focus;
	let block = textblockAt(cleared.document, point.path) as Textblock;
	if (block.type === "code") {
		return insertText(cleared, blocksText(blocks));
	}
	let runs = runsOf(block);
	let head = sliceRuns(runs, 0, point.offset);
	let tail = sliceRuns(runs, point.offset);
	let rest = normalizeIncoming(blocks.map((each) => stripPositions(each)));
	let [first] = rest;
	if (rest.length === 1 && first?.type === "paragraph") {
		let inserted = runsOf(first);
		let next = replaceAt(cleared.document, point.path, [
			withRuns(block, [...head, ...inserted, ...tail]),
		]);
		let offset = point.offset + runsLength(inserted);
		return settle(next, caret({ path: point.path, offset }));
	}
	let left: Markdown.Block = withRuns(block, head);
	if (first?.type === "paragraph") {
		left = withRuns(block, [...head, ...runsOf(first)]);
		rest = rest.slice(1);
	}
	let last = rest.at(-1);
	let caretOffset = 0;
	if (last?.type === "paragraph") {
		caretOffset = runsLength(runsOf(last));
		rest[rest.length - 1] = withRuns(last, [...runsOf(last), ...tail]);
	} else {
		rest.push(withRuns(emptyParagraph(), tail));
	}
	let index = textblockIndex(cleared.document, point.path) + countTextblocks([left, ...rest]) - 1;
	let next = replaceAt(cleared.document, point.path, [left, ...rest]);
	return settle(next, caret(pointAtTextblock(next, index, caretOffset)));
}
