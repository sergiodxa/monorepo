/**
 * Finds and masks listed words in text people write. Words match whole, so a town or a surname
 * that happens to contain one stays readable, and the usual disguises (`sh1t`, `fuuuck`, `f.u.c.k`)
 * still count as the word they stand for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Matcher } from "./matcher.js";

/** Words to look for. Case, accents and common disguises are matched from the plain spelling. */
export interface WordList {
	/** Rude words that are often harmless in context, such as a reader's surprise. */
	swears?: readonly string[];
	/** Slurs, and phrases telling someone to hurt themselves. */
	abuse?: readonly string[];
}

/** Characters that take no space on screen, typed inside a word to hide it. */
const INVISIBLE = /[\u00ad\u200b-\u200d\u2060\ufeff]/;

/** Accents written after the letter they belong to. */
const ACCENTS = /\p{M}+/gu;

/** The plain form of each character past ASCII read so far, which texts repeat often. */
const PLAIN = new Map<number, string>();

/** How many plain forms are kept: the characters of several alphabets. */
const PLAIN_LIMIT = 2_000;

/**
 * One character past ASCII as the plain letter a reader takes it for, without case or accents.
 * `ñ` is a letter of its own, any sign becomes a space, and an invisible one disappears.
 */
function plainLetter(code: number): string {
	let known = PLAIN.get(code);
	if (known !== undefined) return known;
	let character = String.fromCodePoint(code);
	let letter = character.toLowerCase().normalize("NFD");
	if (INVISIBLE.test(character)) letter = "";
	else if (letter.startsWith("n\u0303")) letter = "ñ";
	else {
		letter = letter.replace(ACCENTS, "").normalize("NFC");
		if (/^[^\p{L}\p{N}\0-\x7f]/u.test(letter)) letter = " ";
	}
	if (PLAIN.size < PLAIN_LIMIT) PLAIN.set(code, letter);
	return letter;
}

/** A text in plain letters, and where they come from in the text as written. */
interface PlainText {
	letters: string;
	/** Pairs of a position in `letters` and the position it was written at, one after each change. */
	moves: ReadonlyArray<number>;
}

/** Where the first character past ASCII is, or the text's length. */
function asciiEnd(text: string, from: number): number {
	let at = from;
	while (at < text.length && text.charCodeAt(at) < 128) at++;
	return at;
}

/** Whether the character before a position is an `n`, which a tilde there turns into `ñ`. */
function followsN(text: string, at: number): boolean {
	return at > 0 && (text.charCodeAt(at - 1) | 32) === 110;
}

/** Reduces a text to plain letters. ASCII stays as written: the matcher reads its case and digits. */
function plainText(text: string): PlainText {
	let at = asciiEnd(text, 0);
	if (at === text.length) return { letters: text, moves: [] };
	let letters = "";
	let moves: Array<number> = [];
	let from = 0;
	while (at < text.length) {
		let code = text.codePointAt(at)!;
		let tilde = code === 0x303 && followsN(text, at);
		letters += text.slice(from, tilde ? at - 1 : at) + (tilde ? "ñ" : plainLetter(code));
		from = at + (code > 0xffff ? 2 : 1);
		moves.push(letters.length, from);
		at = asciiEnd(text, from);
	}
	return { letters: letters + text.slice(from), moves };
}

/** Where a position in a text's plain letters was written, by bisecting the changes before it. */
function written(moves: ReadonlyArray<number>, position: number): number {
	let low = 0;
	let high = moves.length / 2;
	while (low < high) {
		let middle = (low + high) >> 1;
		if (moves[middle * 2]! <= position) low = middle + 1;
		else high = middle;
	}
	return low === 0 ? position : moves[low * 2 - 1]! + position - moves[low * 2 - 2]!;
}

/** A listed word in the plain letters its text is searched in. */
function plain(word: string): string {
	return plainText(word.trim()).letters.toLowerCase().replace(/\s+/g, " ");
}

/** Words without repeats, longest first so a phrase wins over a word it starts with. */
function ordered(words: readonly string[]): Array<string> {
	return [...new Set(words)].filter((word) => word !== "").sort((a, b) => b.length - a.length);
}

/** Finds and masks the words of its lists. Build one and reuse it: the lists compile once. */
export class ProfanityFilter {
	#matcher: Matcher;
	/** How many of the matcher's words are abuse; they come first. */
	#abuse: number;

	/** @param options The lists to look for, and the words to leave out of them. */
	constructor(options: ProfanityFilter.Options) {
		let except = new Set((options.except ?? []).map(plain));
		let words = (kind: keyof WordList) =>
			ordered(
				options.lists
					.flatMap((list) => list[kind] ?? [])
					.map(plain)
					.filter((word) => !except.has(word)),
			);
		let abuse = words("abuse");
		this.#abuse = abuse.length;
		this.#matcher = new Matcher([...abuse, ...words("swears")]);
	}

	/**
	 * Every listed word in the text, in reading order. A word on both a swear and an abuse list
	 * is reported as abuse.
	 *
	 * @param text What someone wrote.
	 */
	find(text: string): Array<ProfanityFilter.Match> {
		if (this.#matcher.next(text, 0, true) === undefined) return [];
		let matches: Array<ProfanityFilter.Match> = [];
		let { letters, moves } = plainText(text);
		let found = this.#matcher.next(letters, 0);
		while (found !== undefined) {
			let index = written(moves, found.start);
			matches.push({
				kind: found.word < this.#abuse ? "abuse" : "swear",
				text: text.slice(index, written(moves, found.end)),
				index,
			});
			found = this.#matcher.next(letters, found.end);
		}
		return matches;
	}

	/**
	 * The text with every listed word reduced to its first character and asterisks, the same
	 * length as before. Everything around the words is left as written.
	 *
	 * @param text What someone wrote.
	 * @example filter.mask("Oh. Shit."); // "Oh. S***."
	 */
	mask(text: string): string {
		let matches = this.find(text);
		if (matches.length === 0) return text;
		let masked = "";
		let end = 0;
		for (let match of matches) {
			masked += text.slice(end, match.index) + match.text.slice(0, 1);
			masked += match.text.slice(1).replace(/\S/g, "*");
			end = match.index + match.text.length;
		}
		return masked + text.slice(end);
	}
}

/** The types a {@link ProfanityFilter} reads and returns. */
export namespace ProfanityFilter {
	/** How a filter is built. */
	export interface Options {
		lists: readonly WordList[];
		/** Words of the lists to allow, such as one that is also a character's name. */
		except?: readonly string[];
	}

	/** `abuse` is worth a person's review; a `swear` is usually fine to mask and publish. */
	export type Kind = "swear" | "abuse";

	/** One word found. */
	export interface Match {
		kind: Kind;
		/** The word as it was written, disguise included. */
		text: string;
		/** Where it starts in the text. */
		index: number;
	}
}

/**
 * Builds a filter over one or more word lists.
 *
 * @param options The lists to look for, and the words to leave out of them.
 * @example createProfanityFilter({ lists: [ENGLISH, SPANISH] });
 */
export function createProfanityFilter(options: ProfanityFilter.Options): ProfanityFilter {
	return new ProfanityFilter(options);
}
