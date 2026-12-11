/**
 * Block ids: a block gets one the first time something refers to it, such as a comment or a
 * link, and keeps it through edits; a block split in two leaves the id on its first half. The
 * id is the block's `{% #id %}` annotation, so it saves with the Markdown and nothing else does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { EditorState } from "./state.js";
import type { Path } from "./tree.js";

import { nodeAt, replaceAt } from "./tree.js";

/** The characters a generated id is spelled with, so it reads well inside an annotation. */
const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

/** How many of {@link ALPHABET}'s characters are letters, which come first. */
const LETTERS = 24;

/** @returns The id of the block at `path`, when it has one */
export function blockIdAt(document: Markdown.Document, path: Path): string | undefined {
	let node = nodeAt(document, path);
	if (!node || !("attributes" in node)) return undefined;
	let id = (node.attributes as Markdown.Attributes | undefined)?.id;
	return typeof id === "string" ? id : undefined;
}

/** @returns The path of the block whose id is `id`, or `undefined` when no block has it */
export function findBlock(document: Markdown.Document, id: string): Path | undefined {
	return search(document.children, id, []);
}

/** Walks `blocks` depth first for the block with `id`. */
function search(blocks: Markdown.Node[], id: string, path: Path): Path | undefined {
	for (let [index, block] of blocks.entries()) {
		let at = [...path, index];
		let attributes = "attributes" in block ? (block.attributes as Markdown.Attributes) : undefined;
		if (attributes?.id === id) return at;
		if ("children" in block && Array.isArray(block.children) && block.type !== "paragraph") {
			let found = search(block.children as Markdown.Node[], id, at);
			if (found) return found;
		}
	}
	return undefined;
}

/**
 * Gives the block at `path` an id, unless it has one, unique within the document.
 *
 * @returns The state with the id written and the id itself
 * @throws {RangeError} When nothing stands at `path`
 */
export function withBlockId(state: EditorState, path: Path): { state: EditorState; id: string } {
	let existing = blockIdAt(state.document, path);
	if (existing) return { state, id: existing };
	let node = nodeAt(state.document, path);
	if (!node || path.length === 0) throw new RangeError(`No block at ${path.join(".")}`);
	let id = generateId();
	while (findBlock(state.document, id)) id = generateId();
	let attributes = "attributes" in node ? (node.attributes as Markdown.Attributes) : undefined;
	let block = { ...node, attributes: { ...attributes, id } } as Markdown.Block;
	return { state: { ...state, document: replaceAt(state.document, path, [block]) }, id };
}

/**
 * @returns Six random characters, about half a billion possibilities, starting with a letter
 * since an annotation's `#id` must
 */
function generateId(): string {
	let id = randomCharacter(LETTERS);
	while (id.length < 6) id += randomCharacter(ALPHABET.length);
	return id;
}

/**
 * Picks one of the first `count` characters of {@link ALPHABET} with equal odds, by drawing
 * again whenever a byte lands in the remainder 256 leaves after its last whole multiple.
 */
function randomCharacter(count: number): string {
	let limit = 256 - (256 % count);
	let byte = crypto.getRandomValues(new Uint8Array(1))[0] ?? limit;
	while (byte >= limit) byte = crypto.getRandomValues(new Uint8Array(1))[0] ?? limit;
	return ALPHABET[byte % count] ?? "";
}

/**
 * Drops an id a later block repeats, as when splitting a block copies its annotation to both
 * halves, so every id names one block.
 */
export function dedupeIds(blocks: Markdown.Block[], seen: Set<string>): Markdown.Block[] {
	let changed = false;
	let result = blocks.map((block) => {
		let next = dedupeBlock(block, seen);
		if (next !== block) changed = true;
		return next;
	});
	return changed ? result : blocks;
}

/** @returns `block` without a repeated id, its child blocks checked too */
function dedupeBlock(block: Markdown.Block, seen: Set<string>): Markdown.Block {
	let next = block;
	let attributes = "attributes" in block ? (block.attributes as Markdown.Attributes) : undefined;
	let id = attributes?.id;
	if (typeof id === "string" && seen.has(id)) {
		let rest = { ...attributes };
		delete rest.id;
		next = { ...block, attributes: rest } as Markdown.Block;
	} else if (typeof id === "string") {
		seen.add(id);
	}
	if (
		"children" in next &&
		Array.isArray(next.children) &&
		next.type !== "paragraph" &&
		next.type !== "heading"
	) {
		let children = dedupeIds(next.children as Markdown.Block[], seen);
		if (children !== next.children) next = { ...next, children } as Markdown.Block;
	}
	return next;
}
