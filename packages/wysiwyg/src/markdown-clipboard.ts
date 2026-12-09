/**
 * Markdown on the clipboard: pasted plain text read as Markdown and copied blocks written as
 * Markdown. It is the one part of the editor that loads the Markdown parser and stringifier,
 * so a page opts into their size here; the document itself stays a tree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";

import type { Extension } from "./lib/extension.js";

import { NO_POSITION, stripPositions } from "./lib/tree.js";

/**
 * Markdown on the clipboard: plain text pastes as the Markdown it spells, with the tags and
 * syntaxes the other extensions register, and copying writes Markdown as the plain text.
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
	};
}
