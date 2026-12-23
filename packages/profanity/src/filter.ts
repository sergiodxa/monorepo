/**
 * Finds and masks listed words in text people write. Words match whole, so a town or a surname
 * that happens to contain one stays readable, and the usual disguises (`sh1t`, `fuuuck`, `f.u.c.k`)
 * still count as the word they stand for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Words to look for. Case, accents and common disguises are matched from the plain spelling. */
export interface WordList {
	/** Rude words that are often harmless in context, such as a reader's surprise. */
	swears?: readonly string[];
	/** Slurs, and phrases telling someone to hurt themselves. */
	abuse?: readonly string[];
}

/** The letter each digit is typed for. */
const DIGITS: Record<string, string> = {
	"0": "o",
	"1": "i",
	"3": "e",
	"4": "a",
	"5": "s",
	"7": "t",
};

/** The sign typed for a letter. It counts as the letter inside a word and as a sign around it. */
const SIGNS: Record<string, string> = { a: "@", i: "!", s: "$" };

/** Characters that take no space on screen, typed inside a word to hide it. */
const INVISIBLE = /[\u00ad\u200b-\u200d\u2060\ufeff]/;

/** One sign or space between two letters, in text already reduced to its plain letters. */
const SEPARATOR = "[\\0-\\t\\v-/:-@\\[-`{-~]";

/** A character with the accents written after it. */
const CHARACTER = /\P{M}\p{M}*|\p{M}+/gu;

/**
 * One character as the plain letter a reader takes it for, without case or accents. `ñ` is a
 * letter of its own, any sign outside ASCII becomes a space, and an invisible one disappears.
 */
function plainLetter(character: string): string {
	if (INVISIBLE.test(character)) return "";
	let letter = character
		.toLowerCase()
		.normalize("NFD")
		.replace(/(?<!n)\p{M}+|(?<=n)(?!\u0303)\p{M}+/gu, "")
		.normalize("NFC");
	if (/^[^\p{L}\p{N}\0-\x7f]/u.test(letter)) return " ";
	return DIGITS[letter] ?? letter;
}

/** A listed word in the plain letters its text is searched in. */
function plain(word: string): string {
	return word.trim().replace(CHARACTER, plainLetter).replace(/\s+/g, " ");
}

/** A text in plain letters, and where each of them starts in the text as written. */
interface PlainText {
	letters: string;
	starts: Array<number>;
}

/** Reduces a text to plain letters, so one short pattern per word covers all its disguises. */
function plainText(text: string): PlainText {
	let letters = "";
	let starts: Array<number> = [];
	for (let match of text.matchAll(CHARACTER)) {
		let letter = plainLetter(match[0]);
		letters += letter;
		for (let unit = 0; unit < letter.length; unit++) starts.push(match.index);
	}
	return { letters, starts };
}

/** The pattern of one letter, with the sign that is typed for it. */
function letterPattern(letter: string): string {
	let sign = SIGNS[letter];
	return sign === undefined ? letter.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&") : `[${letter}${sign}]`;
}

/**
 * The pattern of one word: its letters in a row, each repeated at least as often as it is
 * spelled, or every letter set apart by one sign or space. Neighboring letters share no
 * characters, so matching stays linear in the length of the text.
 */
function wordPattern(word: string): string {
	let together = [...word.matchAll(/(.)\1*/gu)]
		.map(([run, letter]) =>
			letter === " " ? "\\s+" : `${letterPattern(letter!)}{${Array.from(run).length},}`,
		)
		.join("");
	if (word.includes(" ")) return together;
	return `${together}|${Array.from(word, letterPattern).join(SEPARATOR)}`;
}

/** One alternation over words, longest first so a phrase wins over a word it starts with. */
function anyOf(words: Iterable<string>): string {
	let patterns = [...new Set(words)]
		.filter((word) => word !== "")
		.sort((a, b) => b.length - a.length)
		.map(wordPattern);
	return patterns.length === 0 ? "(?!)" : patterns.join("|");
}

/** Finds and masks the words of its lists. Build one and reuse it: the lists compile once. */
export class ProfanityFilter {
	#pattern: RegExp;

	/** @param options The lists to look for, and the words to leave out of them. */
	constructor(options: ProfanityFilter.Options) {
		let except = new Set((options.except ?? []).map(plain));
		let words = (kind: keyof WordList) =>
			options.lists
				.flatMap((list) => list[kind] ?? [])
				.map(plain)
				.filter((word) => !except.has(word));
		this.#pattern = new RegExp(
			`(?<![\\p{L}\\p{N}\\p{M}])(?:(${anyOf(words("abuse"))})|${anyOf(words("swears"))})(?![\\p{L}\\p{N}\\p{M}])`,
			"gu",
		);
	}

	/**
	 * Every listed word in the text, in reading order. A word on both a swear and an abuse list
	 * is reported as abuse.
	 *
	 * @param text What someone wrote.
	 */
	find(text: string): Array<ProfanityFilter.Match> {
		let { letters, starts } = plainText(text);
		return [...letters.matchAll(this.#pattern)].map((match) => {
			let index = starts[match.index]!;
			let end = starts[match.index + match[0].length] ?? text.length;
			return {
				kind: match[1] === undefined ? "swear" : "abuse",
				text: text.slice(index, end),
				index,
			};
		});
	}

	/**
	 * The text with every listed word reduced to its first character and asterisks, the same
	 * length as before. Everything around the words is left as written.
	 *
	 * @param text What someone wrote.
	 * @example filter.mask("Oh. Shit."); // "Oh. S***."
	 */
	mask(text: string): string {
		let masked = "";
		let end = 0;
		for (let match of this.find(text)) {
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
