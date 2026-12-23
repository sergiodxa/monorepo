/**
 * Finds listed words in text already reduced to its plain letters. The words form one tree of
 * letters walked once from each word's start, so the time to read a text depends on its length
 * and barely on how many words are listed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The letter each digit and sign is typed for. */
const TYPED_FOR: Record<string, string> = {
	"0": "o",
	"1": "i",
	"3": "e",
	"4": "a",
	"5": "s",
	"7": "t",
	"!": "i",
	$: "s",
	"@": "a",
};

/** Where one listed word was found: its place in the list and the end of the match. */
export interface Found {
	/** The word's index in the list the matcher was built with. */
	word: number;
	start: number;
	end: number;
}

/** The answer for a text that must be reduced to plain letters before it can be read. */
const UNREAD: Found = { word: -1, start: 0, end: 0 };

/** Bit of {@link KINDS}: a letter or digit, which joins the word it touches. */
const WORD = 1;

/** Bit of {@link KINDS}: a sign or space that may set two letters of a word apart. */
const APART = 2;

/** What each ASCII character is. Every character past it that reaches the matcher is a letter. */
const KINDS = Uint8Array.from({ length: 128 }, (_, code) => {
	if (/[a-z0-9]/i.test(String.fromCharCode(code))) return WORD;
	return code === 10 ? 0 : APART;
});

/** The character a listed word is matched by: lowercase, digits and signs as their letters. */
function canonical(character: string): string {
	if (/\s/.test(character)) return " ";
	let lower = character.toLowerCase();
	return TYPED_FOR[lower] ?? lower;
}

/** Whether a character is part of a word, so a match may neither start after it nor end before it. */
function isWord(code: number): boolean {
	return code > 127 || KINDS[code] === WORD;
}

/** Looks for a fixed list of words. Earlier words win where several match at one place. */
export class Matcher {
	/** The number of each ASCII character's letter, or 0 when no word uses it. */
	#ascii = new Uint8Array(128);
	/** The number of each letter past ASCII that a word uses. */
	#others = new Map<number, number>();
	/** How many letters are numbered, 0 included: the length of one node's row. */
	#width: number;
	/** The node each node leads to by each letter, one row per node; 0 leads nowhere. */
	#next: Uint16Array | Uint32Array;
	/** One more than the index of the word that ends at each node, or 0. */
	#ends: Uint32Array;
	/** 1 for each pair of letters some match starts with, and for a letter and a sign after it. */
	#pairs: Uint8Array;
	/** The number of the space between the words of a phrase, or -1 when no phrase is listed. */
	#space: number;
	/** The best match of the walk under way. */
	#word = 0;
	#end = 0;
	/** The last run of one letter measured, so a long one is measured once. */
	#runStart = 0;
	#runEnd = 0;

	/** @param words The words in plain letters, from the one that wins to the one that yields. */
	constructor(words: readonly string[]) {
		let spelled = words.map((word) => Array.from(word, canonical).join(""));
		let letters = [...new Set(spelled.flatMap((word) => word.split("")))];
		this.#width = letters.length + 1;
		this.#space = letters.indexOf(" ") + 1 || -1;
		for (let [index, letter] of letters.entries()) {
			if (letter.charCodeAt(0) > 127) this.#others.set(letter.charCodeAt(0), index + 1);
		}
		for (let code = 0; code < 128; code++) {
			this.#ascii[code] = letters.indexOf(canonical(String.fromCharCode(code))) + 1;
		}

		let size = spelled.reduce((total, word) => total + word.length, 1);
		this.#next =
			size < 65_536 ? new Uint16Array(size * this.#width) : new Uint32Array(size * this.#width);
		this.#ends = new Uint32Array(size);
		let nodes = 1;
		for (let [index, word] of spelled.entries()) {
			let node = 0;
			for (let at = 0; at < word.length; at++) {
				let edge = node * this.#width + this.#letter(word.charCodeAt(at));
				if (this.#next[edge] === 0) this.#next[edge] = nodes++;
				node = this.#next[edge]!;
			}
			if (this.#ends[node] === 0) this.#ends[node] = index + 1;
		}

		this.#pairs = new Uint8Array(this.#width * 256);
		for (let first = 1; first < this.#width; first++) {
			let node = this.#next[first]!;
			if (node === 0) continue;
			for (let code = 0; code < 128; code++) {
				let letter = this.#ascii[code]!;
				let leads = letter === first || this.#next[node * this.#width + letter] !== 0;
				if (leads || KINDS[code] === APART || this.#ends[node] !== 0) {
					this.#pairs[(first << 8) | code] = 1;
				}
			}
			this.#pairs[(first << 8) | 128] = 1;
		}
	}

	/**
	 * The next listed word at or after a position, or `undefined`. A match starts where a word
	 * may, so the rest of a word that starts none is skipped, with the sign or space after it.
	 *
	 * @param text Text in plain letters; ASCII may keep its case and digits.
	 * @param from Where to start looking. The character before it still counts as its neighbor.
	 * @param stop Whether to answer {@link UNREAD} at the first character past ASCII, so one pass
	 * over a text as written tells whether it needs reducing at all.
	 */
	next(text: string, from: number, stop = false): Found | undefined {
		this.#runEnd = 0;
		let kinds = KINDS;
		let ascii = this.#ascii;
		let pairs = this.#pairs;
		let length = text.length;
		let at = from;
		if (from > 0 && isWord(text.charCodeAt(from - 1))) {
			while (at < length && isWord(text.charCodeAt(at))) at++;
			at++;
		}
		while (at < length) {
			let code = text.charCodeAt(at);
			if (code > 127 && stop) return UNREAD;
			let letter = code < 128 ? ascii[code]! : this.#letter(code);
			let start = at++;
			let after = at < length ? text.charCodeAt(at) : 0;
			if (letter !== 0 && pairs[(letter << 8) | (after < 128 ? after : 128)] === 1) {
				let found = this.#opens(text, start, letter) ? this.#at(text, start) : undefined;
				if (found !== undefined) return found;
			}
			if (code < 128 && kinds[code] !== WORD) continue;
			while (after > 127 || kinds[after] === WORD) {
				if (after > 127 && stop) return UNREAD;
				at++;
				if (at >= length) return undefined;
				after = text.charCodeAt(at);
			}
			at++;
		}
		return undefined;
	}

	/**
	 * Whether the third character can follow the first two in some listed word. Most ordinary words
	 * that open like a listed one part from it here, before the walks that measure a match.
	 */
	#opens(text: string, start: number, first: number): boolean {
		let after = text.charCodeAt(start + 1);
		if (start + 2 >= text.length || after > 127 || KINDS[after] !== WORD) return true;
		let second = this.#ascii[after]!;
		if (second === first) return true;
		let node = this.#next[this.#next[first]! * this.#width + second]!;
		let third = this.#letter(text.charCodeAt(start + 2));
		return (
			third === second || this.#ends[node] !== 0 || this.#next[node * this.#width + third] !== 0
		);
	}

	/** The word that wins among those starting at a position, or `undefined`. */
	#at(text: string, start: number): Found | undefined {
		this.#word = 0;
		this.#together(text, start, 0);
		this.#apart(text, start);
		return this.#word === 0 ? undefined : { word: this.#word - 1, start, end: this.#end };
	}

	/** The number of a character's letter, or 0 when no word uses it. */
	#letter(code: number): number {
		return code < 128 ? this.#ascii[code]! : (this.#others.get(code) ?? 0);
	}

	/** Keeps a match when its word comes before the best one so far. */
	#keep(node: number, end: number): void {
		let word = this.#ends[node]!;
		if (this.#word === 0 || word < this.#word) {
			this.#word = word;
			this.#end = end;
		}
	}

	/** Where the run of one letter that starts at a position ends. */
	#run(text: string, at: number, letter: number): number {
		if (at > this.#runStart && at < this.#runEnd) return this.#runEnd;
		let end = at + 1;
		while (end < text.length && this.#letter(text.charCodeAt(end)) === letter) end++;
		this.#runStart = at;
		this.#runEnd = end;
		return end;
	}

	/** Follows letters in a row, each written at least as often as the word spells it. */
	#together(text: string, at: number, from: number): void {
		let letter = at < text.length ? this.#letter(text.charCodeAt(at)) : 0;
		if (letter === 0 || this.#next[from * this.#width + letter] === 0) return;
		let run = this.#run(text, at, letter);
		let node = from;
		for (let written = at + 1; written <= run; written++) {
			node = this.#next[node * this.#width + letter]!;
			if (node === 0) return;
			if (this.#ends[node] !== 0) {
				let end = run;
				while (end >= written && end < text.length && isWord(text.charCodeAt(end))) end--;
				if (end >= written) this.#keep(node, end);
			}
			this.#together(text, run, node);
		}
	}

	/** Follows letters set apart by exactly one sign or space each. */
	#apart(text: string, start: number): void {
		let node = 0;
		for (let at = start; at < text.length; at += 2) {
			let letter = this.#letter(text.charCodeAt(at));
			node = letter === this.#space ? 0 : this.#next[node * this.#width + letter]!;
			if (node === 0) return;
			let after = at + 1 < text.length ? text.charCodeAt(at + 1) : 0;
			if (after > 127) return;
			let last = at + 1 === text.length || KINDS[after] !== WORD;
			if (last && this.#ends[node] !== 0) this.#keep(node, at + 1);
			if (KINDS[after] !== APART) return;
		}
	}
}
