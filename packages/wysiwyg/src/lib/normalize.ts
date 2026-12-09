/**
 * The one pass every change ends with, so a document has exactly one form: inline content
 * in normal run order, no empty lists, items or quotes, neighbouring lists of one kind
 * joined, and a paragraph after a trailing island or code block where the caret can land.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import { dedupeIds } from "./ids.js";
import { fromRuns, toRuns } from "./runs.js";
import { emptyParagraph, isContainer, isTextblock } from "./tree.js";

/**
 * Normalizes structure, sharing every block it leaves as it was. No textblock is added
 * before or removed from the document, so the n-th textblock stays the n-th; the paragraph
 * after a trailing code block gives Enter and the arrow keys somewhere to leave it for.
 *
 * @param document - The document an edit produced
 * @param inline - Also rebuild every textblock's inline content, which a loaded document needs once
 */
export function normalize(document: Markdown.Document, inline = false): Markdown.Document {
	let children = dedupeIds(normalizeBlocks(document.children, inline), new Set());
	let last = children.at(-1);
	if (!last || last.type === "code" || (!isTextblock(last) && !isContainer(last))) {
		children = [...children, emptyParagraph()];
	}
	return children === document.children ? document : { ...document, children };
}

/**
 * @returns Blocks arriving from outside the editor, such as a paste, with every textblock's
 * inline content in normal form, so a parsed node the editor keeps as text becomes text
 */
export function normalizeIncoming(blocks: Markdown.Block[]): Markdown.Block[] {
	return normalizeBlocks(blocks, true);
}

/** @returns `blocks` normalized, the same array when nothing in it changed */
function normalizeBlocks(blocks: Markdown.Block[], inline: boolean): Markdown.Block[] {
	let result: Markdown.Block[] = [];
	let changed = false;
	for (let block of blocks) {
		let next = normalizeBlock(block, inline);
		if (next !== block) changed = true;
		if (next === null) continue;
		let previous = result.at(-1);
		if (previous?.type === "list" && next.type === "list" && previous.ordered === next.ordered) {
			result[result.length - 1] = {
				...previous,
				tight: previous.tight && next.tight,
				children: [...previous.children, ...next.children],
			};
			changed = true;
			continue;
		}
		result.push(next);
	}
	return changed ? result : blocks;
}

/** @returns The block normalized, `null` when it holds nothing and should go */
function normalizeBlock(block: Markdown.Block, inline: boolean): Markdown.Block | null {
	if (isContainer(block)) {
		let children = normalizeBlocks(block.children, inline);
		if (children.length === 0) return null;
		return children === block.children ? block : ({ ...block, children } as Markdown.Block);
	}
	if (inline && (block.type === "paragraph" || block.type === "heading")) {
		return { ...block, children: fromRuns(toRuns(block.children)) };
	}
	return block;
}
