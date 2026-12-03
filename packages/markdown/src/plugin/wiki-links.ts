/**
 * A `Markdown.walk` visitor that turns `[[Target]]` and `[[Target|label]]` in prose into
 * links whose href the caller resolves, so notes and wikis link pages by name. Code,
 * existing links and image alt text keep the brackets as written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

import { sliceText, textPosition, textRunVisitor } from "../lib/text-runs.js";

/** How a wiki link's target becomes a URL. */
export interface WikiLinksOptions {
	/**
	 * Maps a target, trimmed of surrounding whitespace, to the link's href.
	 * @returns The href, or `undefined` to keep the brackets as written
	 */
	resolve(target: string): string | undefined;
}

/** `[[target]]` or `[[target|label]]`, each part on one line and free of brackets. */
const WIKI_LINK = /\[\[([^[\]|\n]+)(?:\|([^[\]\n]+))?\]\]/g;

/**
 * Builds the visitor. Each paragraph, heading, table cell, or block-level tag or element
 * holding inline content is read as one run, descending into emphasis and inline tags
 * and stopping at links, images and code. A run with no wiki link is handed back as the
 * same object, and a link's text takes the label, or the target as written without one.
 *
 * @param options - How a target resolves to an href
 * @returns A visitor to pass to `Markdown.walk`, alone or spread beside others
 * @example Markdown.walk(document, wikiLinks({ resolve: (target) => `/wiki/${slug(target)}` }))
 */
export function wikiLinks(options: WikiLinksOptions) {
	/** The text node split around every wiki link whose target resolves. */
	function split(text: Markdown.Text): Markdown.Inline[] | undefined {
		let pieces: Markdown.Inline[] = [];
		let cursor = 0;

		for (let match of text.value.matchAll(WIKI_LINK)) {
			let [written, rawTarget = "", rawLabel] = match;
			let target = rawTarget.trim();
			let label = rawLabel?.trim();
			if (target === "" || label === "") continue;

			let href = options.resolve(target);
			if (href === undefined) continue;

			let start = match.index;
			let end = start + written.length;
			let labelStart = rawLabel === undefined ? start + 2 : start + 3 + rawTarget.length;
			let labelEnd = rawLabel === undefined ? labelStart + rawTarget.length : end - 2;

			if (start > cursor) pieces.push(sliceText(text, cursor, start));
			pieces.push({
				type: "link",
				href,
				children: [
					{
						type: "text",
						value: label ?? target,
						position: textPosition(text, labelStart, labelEnd),
					},
				],
				position: textPosition(text, start, end),
			});
			cursor = end;
		}

		if (pieces.length === 0) return undefined;
		if (cursor < text.value.length) pieces.push(sliceText(text, cursor, text.value.length));
		return pieces;
	}

	return textRunVisitor(split);
}
