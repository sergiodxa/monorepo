/**
 * Matches a query against pages held in memory. Text is split into words by the rules of its language,
 * so Japanese is searched like any other, and compared without case or accents.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Page } from "../types.js";

/** How many characters an excerpt keeps before the match and in all, before whole words are respected. */
const EXCERPT = { before: 60, length: 160 };

/** A word and where it stands in its text. */
interface Word {
	value: string;
	start: number;
	end: number;
}

/** A page made ready to be searched, which costs enough to keep between searches. */
export interface SearchablePage {
	title: Word[];
	names: Word[];
	text: string;
	words: Word[];
}

/** How well a page matched; the lowest rank is the best. */
export interface Match {
	rank: number;
	excerpt: string;
}

/**
 * @param page - The page to search
 * @param text - Its plain text, with spoilers already left out
 */
export function searchable(page: Page, text: string): SearchablePage {
	return {
		title: wordsOf(page.title, page.language),
		names: [page.title, ...page.aliases].flatMap((name) => wordsOf(name, page.language)),
		text,
		words: wordsOf(text, page.language),
	};
}

/**
 * Builds the test each page is put to. Every word of the query has to appear, and a word of the page
 * may continue the query's, so results show while the reader is still typing.
 *
 * @param query - What the reader wrote
 * @param language - The language they wrote it in
 * @returns A function from a page to its match, or to `null` when it has none
 */
export function matcher(query: string, language: string): (page: SearchablePage) => Match | null {
	let wanted = wordsOf(query, language).map((word) => word.value);

	return (page) => {
		if (wanted.length === 0) return null;

		let first = page.words.find((word) => wanted.some((each) => word.value.startsWith(each)));
		let excerpt = excerptOf(page, first);

		if (page.title.map((word) => word.value).join(" ") === wanted.join(" ")) {
			return { rank: 0, excerpt };
		}
		if (holds(page.names, wanted)) return { rank: 1, excerpt };
		if (holds([...page.names, ...page.words], wanted)) return { rank: 2, excerpt };
		return null;
	};
}

/** Whether every wanted word starts one of the words. */
function holds(words: Word[], wanted: string[]): boolean {
	return wanted.every((each) => words.some((word) => word.value.startsWith(each)));
}

/** Splits text into its words, ready to compare. */
function wordsOf(text: string, language: string): Word[] {
	let words: Word[] = [];
	for (let part of new Intl.Segmenter(language, { granularity: "word" }).segment(text)) {
		if (!part.isWordLike) continue;
		words.push({
			value: plain(part.segment),
			start: part.index,
			end: part.index + part.segment.length,
		});
	}
	return words;
}

/**
 * Drops case and the accents of Latin, Greek and Cyrillic. Marks of other scripts stay, since those
 * tell letters apart: Japanese が is another syllable than か.
 */
function plain(word: string): string {
	return word
		.normalize("NFKD")
		.replace(/[\u0300-\u036F]/gu, "")
		.normalize("NFC")
		.toLowerCase();
}

/** The text around a word, or its beginning, cut between words with a mark where it was cut. */
function excerptOf(page: SearchablePage, match: Word | undefined): string {
	let { text, words } = page;
	if (text.length <= EXCERPT.length) return text;

	let from = (match?.start ?? 0) - EXCERPT.before;
	let first = from <= 0 ? undefined : words.find((word) => word.start >= from);
	let start = first?.start ?? 0;

	let end = match?.end ?? 0;
	for (let word of words) {
		if (word.end > start + EXCERPT.length) break;
		end = Math.max(end, word.end);
	}
	if (words.at(-1)?.end === end) end = text.length;

	return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}
