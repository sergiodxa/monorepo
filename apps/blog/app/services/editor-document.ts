/**
 * Turns a post body stored as Markdown into the document the CMS editor opens, on the
 * server, so the editor island receives a ready tree and the page parses the body with the
 * same rules it renders it with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { createState } from "@sdxc/wysiwyg";

/**
 * The editor's starting document for `markdown` as the JSON the island receives: the tree in
 * the normalized form the editor keeps, without source positions, which nothing past the
 * parser reads. Written back with `Markdown.stringify`, it renders the page the body does.
 *
 * @param markdown - The stored body
 * @returns The JSON, or `null` for a body the parser stops on, which the CMS then edits as
 * Markdown text
 */
export function editorDocument(markdown: string): string | null {
	let parsed = Markdown.parse(markdown);
	if (parsed.status !== "success") return null;
	return JSON.stringify(createState(parsed.data.document).document, withoutPositions);
}

/** Leaves every node's source position out of the JSON, and an attribute of that name in. */
function withoutPositions(key: string, value: unknown): unknown {
	let isPosition =
		key === "position" && typeof value === "object" && value !== null && "start" in value;
	return isPosition ? undefined : value;
}
