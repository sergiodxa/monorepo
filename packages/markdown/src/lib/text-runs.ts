/**
 * Reads the inline content of one paragraph, heading, table cell, tag or element as one
 * run of text, so the parser's cross-reference pass splits text nodes once, outside
 * links, images and code, knowing the character written before each one.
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

/** Elements whose text is a link already or reads as code, which keep their text as written. */
const OPAQUE_ELEMENTS = new Set<string>(["a", "code", "kbd", "samp", "var", "pre"]);

/** The character before the node being read, carried across the run in document order. */
interface Scan {
	previous: string;
}

/**
 * Passes one run's inline nodes through `split`, outside links,
 * images and code, carrying the character before each node across the run.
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

/** An element that is a link or code already, whose text stays as written. */
function isOpaque(node: Markdown.Node): boolean {
	return node.type === "element" && OPAQUE_ELEMENTS.has(node.name);
}
