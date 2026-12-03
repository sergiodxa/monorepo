/**
 * Reads each paragraph, heading, table cell, or block-level tag or element holding
 * inline content as one run of text, so a plugin that turns words into links splits
 * text nodes once, outside links, images and code, and maps each piece to its source.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

/**
 * Splits one text node, given the last character of the run before it (`""` at the
 * run's start, `"\n"` after a break, a letter after a link, image or code).
 * @returns The nodes standing in for the text, or `undefined` to keep it as written
 */
export interface TextSplitter {
	(text: Markdown.Text, previous: string): Markdown.Inline[] | undefined;
}

/** Parents whose children are always inline content. */
const INLINE_PARENTS = new Set<string>([
	"paragraph",
	"heading",
	"tableCell",
	"emphasis",
	"strong",
	"strikethrough",
	"link",
	"image",
]);

/** Node types that only ever stand in an inline slot, so a tag or element holding one holds inline content. */
const INLINE_ONLY = new Set<string>([
	...INLINE_PARENTS,
	"text",
	"inlineCode",
	"softBreak",
	"hardBreak",
	"inlineHtml",
	"footnoteReference",
	"variable",
	"crossReference",
]);

/** Elements whose text is a link already or reads as code, which keep their text as written. */
const OPAQUE_ELEMENTS = new Set<string>(["a", "code", "kbd", "samp", "var", "pre"]);

/** The nodes that can open an inline run. */
type RunRoot =
	| Markdown.Paragraph
	| Markdown.Heading
	| Markdown.TableCell
	| Markdown.Tag
	| Markdown.Element;

/** The character before the node being read, carried across the run in document order. */
interface Scan {
	previous: string;
}

/**
 * The visitor handlers that pass every text node of a run through `split`. A run with
 * nothing to split is handed back as the same object, and a run nested in another
 * run's node is left to the outer one, so each text node is read once.
 *
 * @param split - Turns one text node into the nodes that replace it
 * @returns Handlers to spread into a `Markdown.Visitor`
 */
export function textRunVisitor(split: TextSplitter) {
	/** Reads one run, or leaves it to the ancestor whose run already covers it. */
	function run<N extends RunRoot>(node: N, parent: Markdown.Parent | null): N | undefined {
		if (!holdsInline(node) || isOpaque(node)) return undefined;
		if (parent && (holdsInline(parent) || isOpaque(parent))) return undefined;

		let children = rewriteAll(node.children, split, { previous: "" });
		if (children === undefined) return undefined;
		return { ...node, children } as N;
	}

	return {
		paragraph: run,
		heading: run,
		tableCell: run,
		tag: run,
		element: run,
	} satisfies Markdown.Visitor;
}

/**
 * Passes one run's inline nodes through `split` the way {@link textRunVisitor} does,
 * for a caller holding the nodes rather than walking a tree.
 *
 * @param nodes - The inline content of one paragraph, heading, cell, tag or element
 * @param split - Turns one text node into the nodes that replace it
 * @returns The rewritten nodes, or `undefined` when nothing changed
 */
export function rewriteTextRun(
	nodes: Markdown.Inline[],
	split: TextSplitter,
): Markdown.Inline[] | undefined {
	return rewriteAll(nodes, split, { previous: "" }) as Markdown.Inline[] | undefined;
}

/**
 * The nodes with every text node outside links, images and code passed through `split`,
 * or `undefined` when nothing changed, so an untouched subtree is shared whole.
 */
function rewriteAll(
	nodes: Markdown.Node[],
	split: TextSplitter,
	scan: Scan,
): Markdown.Node[] | undefined {
	let rewritten: Markdown.Node[] | undefined;

	for (let [index, node] of nodes.entries()) {
		let replacement = rewriteOne(node, split, scan);
		if (replacement === undefined) {
			rewritten?.push(node);
			continue;
		}
		rewritten ??= nodes.slice(0, index);
		rewritten.push(...replacement);
	}

	return rewritten;
}

/**
 * One node's replacement, or `undefined` when it keeps its text as written. A break
 * reads as whitespace before what follows it, and a link, image, code or variable as a
 * word, so a match written straight after one sees a letter before it.
 */
function rewriteOne(
	node: Markdown.Node,
	split: TextSplitter,
	scan: Scan,
): Markdown.Node[] | undefined {
	if (node.type === "text") {
		let replacement = split(node, scan.previous);
		scan.previous = node.value.slice(-1) || scan.previous;
		return replacement;
	}
	if (node.type === "softBreak" || node.type === "hardBreak") {
		scan.previous = "\n";
		return undefined;
	}
	if (node.type === "inlineHtml" || node.type === "comment") return undefined;
	if (node.type === "link" || node.type === "image" || isOpaque(node) || !("children" in node)) {
		scan.previous = "x";
		return undefined;
	}

	let children = rewriteAll(node.children, split, scan);
	if (children === undefined) return undefined;
	return [{ ...node, children } as Markdown.Node];
}

/**
 * @param text - The text node a stretch is cut from
 * @param start - Index into its value where the stretch begins
 * @param end - Index one past the stretch's last character
 * @returns The stretch as a text node of its own
 */
export function sliceText(text: Markdown.Text, start: number, end: number): Markdown.Text {
	return {
		type: "text",
		value: text.value.slice(start, end),
		position: textPosition(text, start, end),
	};
}

/**
 * The source position of a stretch of a text node. A node on one line whose value is
 * as long as its source maps each character to one column; one whose value an escape or
 * an entity shortened gives every stretch the whole node's position.
 *
 * @param text - The text node the stretch is part of
 * @param start - Index into its value where the stretch begins
 * @param end - Index one past the stretch's last character
 * @returns Where the stretch was written
 */
export function textPosition(text: Markdown.Text, start: number, end: number): Markdown.Position {
	let { start: from, end: to } = text.position;
	if (from.line !== to.line || to.offset - from.offset !== text.value.length) return text.position;
	return {
		start: { line: from.line, column: from.column + start, offset: from.offset + start },
		end: { line: from.line, column: from.column + end, offset: from.offset + end },
	};
}

/** Whether a node's children are inline content, which a tag or element decides by what it holds. */
function holdsInline(node: Markdown.Node): boolean {
	if (INLINE_PARENTS.has(node.type)) return true;
	if (node.type !== "tag" && node.type !== "element") return false;
	return node.children.some((child) => INLINE_ONLY.has(child.type));
}

/** An element that is a link or code already, whose text stays as written. */
function isOpaque(node: Markdown.Node): boolean {
	return node.type === "element" && OPAQUE_ELEMENTS.has(node.name);
}
