/**
 * Addressing inside a document: node paths, immutable splices at a path, and the
 * document-order list of leaves that selection and deletion walk. Every editing
 * function reaches the tree through here, so a path means the same thing everywhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

/** Child indexes from the document down to a node, `[]` being the document itself. */
export type Path = number[];

/** The blocks that hold the text a caret moves through. */
export type Textblock = Markdown.Paragraph | Markdown.Heading | Markdown.Code;

/** A registered tag whose content is blocks, such as a callout, edited in place like a quote. */
export type BlockTag = Markdown.Tag & { children: Markdown.Block[] };

/** The blocks whose children are blocks the editor walks into. */
export type Container =
	| Markdown.List
	| Markdown.ListItem
	| Markdown.Blockquote
	| Markdown.Alert
	| BlockTag;

/** The node types only a block can be, which tell a tag holding blocks from one holding text. */
const BLOCK_ONLY = new Set([
	"paragraph",
	"heading",
	"code",
	"list",
	"blockquote",
	"alert",
	"table",
	"thematicBreak",
	"html",
	"footnoteDefinition",
]);

/** A block a caret stops in or skips over whole, with where it sits. */
export interface Leaf {
	path: Path;
	node: Markdown.Block;
}

/**
 * The position every node the editor holds carries. Offsets into a source go stale on
 * the first edit, so the editor keeps one empty position rather than wrong ones.
 */
export const NO_POSITION: Markdown.Position = Object.freeze({
	start: Object.freeze({ line: 1, column: 1, offset: 0 }),
	end: Object.freeze({ line: 1, column: 1, offset: 0 }),
}) as Markdown.Position;

/** @returns Whether the caret can stand inside `node` */
export function isTextblock(node: Markdown.Node): node is Textblock {
	return node.type === "paragraph" || node.type === "heading" || node.type === "code";
}

/** @returns Whether the editor walks into `node`'s children as part of the flow */
export function isContainer(node: Markdown.Node): node is Container {
	return (
		node.type === "list" ||
		node.type === "listItem" ||
		node.type === "blockquote" ||
		node.type === "alert" ||
		isBlockTag(node)
	);
}

/**
 * @returns Whether `node` is a tag holding blocks, which the caret walks into; a tag with no
 * content or with text content is drawn whole instead
 */
export function isBlockTag(node: Markdown.Node): node is BlockTag {
	if (node.type !== "tag" || node.children.length === 0) return false;
	return node.children.every((child) => BLOCK_ONLY.has(child.type) || isBlockTag(child));
}

/** @returns Whether `children` are blocks rather than inline content, as a tag's or element's may be */
export function holdsBlocks(children: readonly Markdown.Node[]): boolean {
	return children.some((child) => BLOCK_ONLY.has(child.type) || isBlockTag(child));
}

/**
 * @returns Whether `node` wraps blocks the way a quote does, so an empty last block leaves it
 * on Enter and a block at its start lifts out on Backspace
 */
export function isWrapper(
	node: Markdown.Node | undefined,
): node is Markdown.Blockquote | Markdown.Alert | BlockTag {
	return (
		node !== undefined && (node.type === "blockquote" || node.type === "alert" || isBlockTag(node))
	);
}

/**
 * Replaces every node's position with {@link NO_POSITION}, so a document loaded from a
 * parse carries no offsets an edit would make wrong.
 */
export function stripPositions<N extends Markdown.Node>(node: N): N {
	let copy: Record<string, unknown> = { ...node, position: NO_POSITION };
	if ("children" in node && Array.isArray(node.children)) {
		copy.children = (node.children as Markdown.Node[]).map((child) => stripPositions(child));
	}
	return copy as unknown as N;
}

/** @returns The node at `path`, or `undefined` when the path leads nowhere */
export function nodeAt(document: Markdown.Document, path: Path): Markdown.Node | undefined {
	let node: Markdown.Node | undefined = document;
	for (let index of path) {
		if (!node || !("children" in node)) return undefined;
		node = (node.children as Markdown.Node[])[index];
	}
	return node;
}

/**
 * Replaces the node at `path` with `replacement`, which may hold any number of nodes,
 * copying only the ancestors on the way down so every other subtree is shared.
 */
export function replaceAt(
	document: Markdown.Document,
	path: Path,
	replacement: Markdown.Node[],
): Markdown.Document {
	if (path.length === 0) throw new RangeError("The document itself has no siblings to splice");
	return spliceInto(document, path, replacement);
}

/** The recursion behind {@link replaceAt}, one ancestor per call. */
function spliceInto<N extends Markdown.Node>(node: N, path: Path, replacement: Markdown.Node[]): N {
	let children = (node as Markdown.Parent).children as Markdown.Node[];
	let [index, ...rest] = path as [number, ...number[]];
	let next = [...children];
	if (rest.length === 0) {
		next.splice(index, 1, ...replacement);
	} else {
		next[index] = spliceInto(children[index] as Markdown.Node, rest, replacement);
	}
	return { ...node, children: next };
}

/**
 * Every textblock and every block the caret skips whole, in document order. Lists, items,
 * quotes and alerts are walked into; anything else that holds blocks is one leaf.
 */
export function leaves(document: Markdown.Document): readonly Leaf[] {
	let cached = LEAVES.get(document);
	if (cached) return cached;
	let found: Leaf[] = [];
	collectLeaves(document.children, [], found);
	LEAVES.set(document, found);
	return found;
}

/** Each document's leaves and textblocks, read once per document since documents never change. */
const LEAVES = new WeakMap<Markdown.Document, readonly Leaf[]>();

/** Each document's textblocks, as {@link textblocks} found them. */
const TEXTBLOCKS = new WeakMap<Markdown.Document, readonly Leaf[]>();

/** Appends the leaves under `blocks`, whose parent sits at `parentPath`. */
function collectLeaves(blocks: Markdown.Block[], parentPath: Path, found: Leaf[]): void {
	for (let [index, block] of blocks.entries()) {
		let path = [...parentPath, index];
		if (isContainer(block)) collectLeaves(block.children, path, found);
		else found.push({ path, node: block });
	}
}

/** Every textblock in document order, which is the order a selection maps through normalization. */
export function textblocks(document: Markdown.Document): readonly Leaf[] {
	let cached = TEXTBLOCKS.get(document);
	if (cached) return cached;
	let found = leaves(document).filter((leaf) => isTextblock(leaf.node));
	TEXTBLOCKS.set(document, found);
	return found;
}

/** @returns Whether two paths name the same node */
export function samePath(a: Path, b: Path): boolean {
	return a.length === b.length && a.every((value, index) => value === b[index]);
}

/** @returns A negative number when `a` comes first in document order, zero when equal */
export function comparePaths(a: Path, b: Path): number {
	let length = Math.min(a.length, b.length);
	for (let index = 0; index < length; index++) {
		let difference = (a[index] as number) - (b[index] as number);
		if (difference !== 0) return difference;
	}
	return a.length - b.length;
}

/** @returns How many textblocks `blocks` hold, containers walked into */
export function countTextblocks(blocks: Markdown.Block[]): number {
	let count = 0;
	for (let block of blocks) {
		if (isTextblock(block)) count++;
		else if (isContainer(block)) count += countTextblocks(block.children);
	}
	return count;
}

/**
 * @returns `document` with an empty paragraph in every tag named in `names` that holds no
 * blocks, at any depth inside tags, quotes and alerts, since a caret can only enter a textblock
 */
export function fillTags(
	document: Markdown.Document,
	names: ReadonlySet<string>,
): Markdown.Document {
	if (names.size === 0) return document;
	let fill = (blocks: Markdown.Block[]): Markdown.Block[] =>
		blocks.map((block): Markdown.Block => {
			if (block.type === "blockquote" || block.type === "alert") {
				return { ...block, children: fill(block.children) };
			}
			if (block.type !== "tag" || !isBlockList(block.children)) return block;
			if (block.children.length === 0 && names.has(block.name)) {
				return { ...block, children: [emptyParagraph()] };
			}
			return { ...block, children: fill(block.children) };
		});
	return { ...document, children: fill(document.children) };
}

/** @returns Whether a tag's children are blocks, which an empty list counts as */
function isBlockList(children: Markdown.Tag["children"]): children is Markdown.Block[] {
	return children.every(
		(child) => (BLOCK_ONLY as ReadonlySet<string>).has(child.type) || child.type === "tag",
	);
}

/** An empty paragraph, which is where a caret goes when nothing else can hold it. */
export function emptyParagraph(): Markdown.Paragraph {
	return { type: "paragraph", attributes: {}, children: [], position: NO_POSITION };
}
