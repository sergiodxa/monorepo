/**
 * What a page says about itself outside its text: the ids of its headings, the table of contents and
 * the description search engines and link previews show. Spoilers are left out of all three.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Markdown } from "@sdxc/markdown";
import { toPlainText } from "@sdxc/markdown/plain";
import { headings, tableOfContents } from "@sdxc/markdown/plugin/headings";
import { isFailure, success } from "@sdxc/result";

import type { ContentsEntry } from "../contracts.js";

/** The headings a table of contents lists; the page's title is the first level. */
const CONTENTS_LEVELS = [2, 3, 4] as const;

/** What {@link outline} reads beyond the document. */
export interface OutlineOptions {
	/** Stands for a heading that is a spoiler as a whole, which still needs a name to be listed by. */
	spoilerLabel: string;
	/** The title an `item` tag shows for the page it names. */
	title(target: string): string;
}

/** A document with its headings named, and what is said about it. */
export interface Outline {
	document: Markdown.Document;
	contents: ContentsEntry[];
	description: string;
}

/**
 * @param document - A page's parsed text
 * @param options - The words that stand in for tags
 * @returns The document with an `id` on every heading outside a spoiler, its contents and description
 */
export function outline(
	document: Markdown.Document,
	options: OutlineOptions,
): Result<Outline, Markdown.WalkError> {
	let told = Markdown.walk(document, {
		crossReference(node) {
			return textAt(node, String(node.fields.label));
		},
		tag(node) {
			if (node.name === "spoiler") return null;
			if (node.name !== "item") return undefined;
			let { label, page, paragraph } = node.attributes;
			let name = label ?? (typeof page === "string" ? options.title(page) : undefined);
			if (typeof name !== "string") return undefined;
			let text = textAt(node, name);
			return paragraph ? { ...text, type: "paragraph", attributes: {}, children: [text] } : text;
		},
	});
	if (isFailure(told)) return told;

	let ids = new Map<number, string>();
	let named = Markdown.walk(
		told.data,
		Markdown.compose(
			{
				heading(node) {
					let text = tidy(toPlainText(node)) || options.spoilerLabel;
					return { ...node, children: [textAt(node, text)] };
				},
			},
			headings(),
			{
				heading(node) {
					if (typeof node.attributes.id !== "string") return undefined;
					ids.set(node.position.start.offset, node.attributes.id);
					return undefined;
				},
			},
		),
	);
	if (isFailure(named)) return named;

	let linked = Markdown.walk(document, {
		heading(node) {
			let id = ids.get(node.position.start.offset);
			return id === undefined ? undefined : { ...node, attributes: { ...node.attributes, id } };
		},
	});
	if (isFailure(linked)) return linked;

	return success({
		document: linked.data,
		contents: tableOfContents(named.data, { levels: CONTENTS_LEVELS }).map(contentsEntry),
		description: describe(told.data),
	});
}

/** Text standing where a node was. */
function textAt(node: Markdown.Node, value: string): Markdown.Text {
	return { type: "text", value, position: node.position };
}

/** A heading as a template lists it. */
function contentsEntry(entry: ReturnType<typeof tableOfContents>[number]): ContentsEntry {
	return { id: entry.id, text: entry.text, children: entry.children.map(contentsEntry) };
}

/** The first paragraph with something to read once spoilers are gone. */
function describe(document: Markdown.Document): string {
	for (let block of document.children) {
		if (block.type !== "paragraph") continue;
		let text = tidy(toPlainText(block));
		if (/[\p{L}\p{N}]/u.test(text)) return text;
	}
	return "";
}

/** Closes the gaps left by what was taken out: doubled spaces, and one before a period or comma. */
function tidy(text: string): string {
	return text
		.replace(/\s+/g, " ")
		.replace(/ (?=[.,)])/g, "")
		.trim();
}
