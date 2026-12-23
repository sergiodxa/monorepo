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

/** Characters read as each letter: its accented forms and the digits and signs typed for it. */
const LOOKALIKES: Record<string, string> = {
	a: "aàáâãäå@4",
	e: "eèéêë3",
	i: "iìíîï1!",
	o: "oòóôõö0",
	s: "s$5",
	t: "t7",
	u: "uùúûü",
};

/** Letters whose accent may arrive as a separate combining character. */
const VOWELS = "aeiou";

/** Characters that take no space on screen, typed inside a word to hide it. */
const INVISIBLE = "[\\u00ad\\u200b-\\u200d\\u2060\\ufeff]*";

/** A word in lowercase without accents, keeping `ñ`, which is a letter of its own. */
function plain(word: string): string {
	return word
		.trim()
		.toLowerCase()
		.normalize("NFD")
		.replace(/(?<!n)\p{M}+|(?<=n)(?!\u0303)\p{M}+/gu, "")
		.normalize("NFC")
		.replace(/\s+/g, " ");
}

/** The pattern of one letter, in every form a reader takes for it. */
function letterPattern(letter: string): string {
	if (letter === "ñ") return "(?:ñ|n\\u0303)";
	let forms = LOOKALIKES[letter];
	if (forms === undefined) return letter.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&");
	return `[${forms}]${VOWELS.includes(letter) ? "[\\u0300-\\u0308]?" : ""}`;
}

/**
 * The pattern of one word: its letters in a row, each repeated at least as often as it is
 * spelled, or every letter set apart by one sign or space. Neighboring letters share no
 * characters, so matching stays linear in the length of the text.
 */
function wordPattern(word: string): string {
	let together = [...word.matchAll(/(.)\1*/gu)]
		.map(([run, letter]) =>
			letter === " "
				? "\\s+"
				: `(?:${letterPattern(letter!)}${INVISIBLE}){${Array.from(run).length},}`,
		)
		.join("");
	if (word.includes(" ")) return together;
	let apart = Array.from(word, letterPattern).join("[^\\p{L}\\p{N}\\n]");
	return `${together}|${apart}`;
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
			"giu",
		);
	}

	/**
	 * Every listed word in the text, in reading order. A word on both a swear and an abuse list
	 * is reported as abuse.
	 *
	 * @param text What someone wrote.
	 */
	find(text: string): Array<ProfanityFilter.Match> {
		return [...text.matchAll(this.#pattern)].map((match) => ({
			kind: match[1] === undefined ? "swear" : "abuse",
			text: match[0],
			index: match.index,
		}));
	}

	/**
	 * The text with every listed word reduced to its first character and asterisks, the same
	 * length as before. Everything around the words is left as written.
	 *
	 * @param text What someone wrote.
	 * @example filter.mask("Oh. Shit."); // "Oh. S***."
	 */
	mask(text: string): string {
		return text.replace(
			this.#pattern,
			(match) => match.slice(0, 1) + match.slice(1).replace(/\S/g, "*"),
		);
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
