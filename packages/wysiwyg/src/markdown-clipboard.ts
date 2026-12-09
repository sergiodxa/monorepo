/**
 * The editor speaking Markdown at its edges: pasted plain text read as Markdown, copied blocks
 * written as Markdown, and a form field posting Markdown. It is the one part of the editor
 * that loads the Markdown parser and stringifier, so a page opts into their size here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";

import type { Extension } from "./lib/extension.js";

import { NO_POSITION, stripPositions } from "./lib/tree.js";

/**
 * Markdown on the clipboard and in the form: plain text pastes as the Markdown it spells, with
 * the tags and syntaxes the other extensions register; copying writes Markdown as the plain
 * text; and `WysiwygEditor`'s `name` field posts Markdown instead of the tree as JSON.
 *
 * @example new Editor(document, { extensions: [...defaultExtensions(), markdownClipboard()] })
 */
export function markdownClipboard(): Extension {
	return {
		pastedText(text, options) {
			let parsed = Markdown.parse(text, options);
			if (parsed.status !== "success") return undefined;
			return parsed.data.document.children.map((block) => stripPositions(block));
		},
		copiedText(children) {
			let written = Markdown.stringify({ type: "document", children, position: NO_POSITION });
			return written.status === "success" ? written.data : undefined;
		},
		serialize(document) {
			let written = Markdown.stringify(document);
			return written.status === "success" ? written.data : undefined;
		},
	};
}
