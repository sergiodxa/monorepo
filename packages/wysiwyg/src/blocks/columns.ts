/**
 * Columns: a `<columns>` tag of `<column>` tags laid side by side, each edited in place. A
 * filter keeps that shape, refusing any edit that would leave a column's blocks loose in the
 * row, so the saved Markdown always reads as columns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { NodeView } from "../lib/dom.js";
import type { Extension } from "../lib/extension.js";
import type { SlashCommand } from "../lib/suggest.js";

import { wrapBlocks } from "../lib/format.js";
import { emptyParagraph, NO_POSITION } from "../lib/tree.js";

/** Registers `columns` and `column`, draws them as a grid, and keeps every row made of columns. */
export function columns(): Extension {
	return {
		markdown: { tags: { columns: { content: "blocks" }, column: { content: "blocks" } } },
		views: { columns: rowView, column: columnView },
		filter: (next) => (keepsColumns(next.document) ? next : null),
	};
}

/** @returns Slash commands for two and three columns, the blocks at the caret in the first */
export function columnCommands(): SlashCommand[] {
	return [2, 3].map((count) => ({
		label: `${count} columns`,
		keywords: ["columns", "layout", "grid", "side by side"],
		run: (state) =>
			wrapBlocks(state, (children) => [
				tag("columns", [
					tag("column", children),
					...Array.from({ length: count - 1 }, () => tag("column", [emptyParagraph()])),
				]),
			]),
	}));
}

/** @returns A tag holding `children` */
function tag(name: string, children: Markdown.Block[]): Markdown.Tag {
	return { type: "tag", name, attributes: {}, children, position: NO_POSITION };
}

/** @returns Whether every `columns` tag in `node`, at any depth, holds only `column` tags */
function keepsColumns(node: object): boolean {
	let children: unknown[] = "children" in node && Array.isArray(node.children) ? node.children : [];
	if (isTag(node, "columns") && !children.every((child) => isTag(child, "column"))) return false;
	return children.every(
		(child) => typeof child !== "object" || child === null || keepsColumns(child),
	);
}

/** @returns Whether `node` is the tag called `name` */
function isTag(node: unknown, name: string): boolean {
	let tag = node as Partial<Markdown.Tag> | null;
	return tag?.type === "tag" && tag.name === name;
}

/** A row of columns, laid out as equal grid tracks; its columns are its own children. */
function rowView(): NodeView {
	let dom = document.createElement("div");
	dom.style.display = "grid";
	dom.style.gridAutoFlow = "column";
	dom.style.gridAutoColumns = "minmax(0, 1fr)";
	dom.style.gap = "1rem";
	return { dom, content: dom, update: (next) => next.type === "tag" && next.name === "columns" };
}

/** One column, holding its blocks directly. */
function columnView(): NodeView {
	let dom = document.createElement("div");
	dom.style.minWidth = "0";
	return { dom, content: dom, update: (next) => next.type === "tag" && next.name === "column" };
}
