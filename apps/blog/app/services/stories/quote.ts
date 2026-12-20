/**
 * Finds a quote a reader shares inside the paragraph it names, so a quote card only ever
 * prints words the chapter says. The match forgives curly versus straight quotes and runs
 * of spaces, and the card shows the chapter's own characters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ChapterBlock } from "~/app/models/chapter-blocks";

import { blockAnchor, paragraphsOf, textOf } from "~/resources/components/stories/story-block";

/** The longest quote a card prints, about what fits on it in a readable size. */
export const QUOTE_MAX_LENGTH = 280;

/** The shortest quote worth a card; anything shorter reads as a fragment. */
export const QUOTE_MIN_LENGTH = 12;

/** Characters compared as their plain form, so a pasted quote matches the typeset one. */
const PLAIN_FORMS: Record<string, string> = {
	"\u2018": "'",
	"\u2019": "'",
	"\u201C": '"',
	"\u201D": '"',
	"\u2013": "-",
	"\u2014": "-",
	"\u00A0": " ",
};

/**
 * Text in the form quotes are compared in, with where each kept character came from: plain
 * quotes and dashes, lower case, and one space for every run of whitespace.
 */
function comparable(text: string): { value: string; origins: Array<number> } {
	let value = "";
	let origins: Array<number> = [];
	for (let index = 0; index < text.length; index++) {
		let char = text.charAt(index);
		let plain = (PLAIN_FORMS[char] ?? char).toLowerCase();
		if (/\s/.test(plain)) {
			if (value === "" || value.endsWith(" ")) continue;
			plain = " ";
		}
		value += plain;
		origins.push(index);
	}
	if (value.endsWith(" ")) {
		value = value.slice(0, -1);
		origins.pop();
	}
	return { value, origins };
}

/**
 * The quote as the block prints it, when `wanted` is a run of words inside one of the block's
 * paragraphs and its length suits a card; otherwise `null`.
 *
 * @param markdown The block's Markdown.
 * @param wanted The text the reader selected.
 */
export function findQuote(markdown: string, wanted: string): string | null {
	let needle = comparable(wanted).value;
	if (needle.length < QUOTE_MIN_LENGTH || needle.length > QUOTE_MAX_LENGTH) return null;
	for (let pieces of paragraphsOf(markdown)) {
		let paragraph = textOf(pieces);
		let haystack = comparable(paragraph);
		let at = haystack.value.indexOf(needle);
		if (at === -1) continue;
		let start = haystack.origins[at]!;
		let end = haystack.origins[at + needle.length - 1]!;
		return paragraph.slice(start, end + 1);
	}
	return null;
}

/** A quote found in a chapter: the paragraph's anchor and the words as the chapter prints them. */
export interface SharedQuote {
	anchor: string;
	text: string;
}

/**
 * The quote a chapter link shares, when its `quote` names one of the chapter's blocks and its
 * `text` is found there; any other link shares no quote.
 *
 * @param blocks The chapter's blocks.
 * @param search The link's query, carrying `quote` and `text`.
 */
export function sharedQuote(
	blocks: ReadonlyArray<Pick<ChapterBlock, "id" | "markdown">>,
	search: URLSearchParams,
): SharedQuote | null {
	let anchor = search.get("quote");
	let wanted = search.get("text");
	if (!anchor || !wanted) return null;
	let block = blocks.find((candidate) => blockAnchor(candidate.id) === anchor);
	if (block === undefined) return null;
	let text = findQuote(block.markdown, wanted);
	return text === null ? null : { anchor, text };
}
