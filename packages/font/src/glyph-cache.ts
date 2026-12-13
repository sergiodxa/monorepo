/**
 * Per-font memo tables for the lookups text measurement repeats on every character: code
 * point to glyph, glyph to advance, and glyph pair to kerning. Each answers a value it has
 * seen with one or two typed-array reads, and grows only with the characters a font is used for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Code points per page of the BMP glyph table; a page is allocated on its first lookup. */
const PAGE_SIZE = 256;

/** Slots a pair table starts with; it doubles whenever it becomes half full. */
const INITIAL_PAIR_SLOTS = 1024;

/** The key no pair produces: both glyph ids are below 65535, the most a font can hold. */
const EMPTY_PAIR = 0xffffffff;

/**
 * Glyph ids by code point. BMP code points live in 256-entry pages that store `glyph + 1`,
 * so a page's zero fill reads as "not looked up yet"; astral code points live in a map.
 */
export class GlyphCache {
	#pages: (Uint16Array | undefined)[] = [];
	#astral = new Map<number, number>();

	/**
	 * The cached glyph of a code point, `-1` when it has not been stored yet; a negative or
	 * fractional number is never stored, so it answers `-1` too.
	 *
	 * @param codePoint - Any number.
	 */
	get(codePoint: number): number {
		if ((codePoint & 0xffff) === codePoint) {
			let page = this.#pages[codePoint >> 8];
			if (page === undefined) return -1;
			return (page[codePoint & 0xff] as number) - 1;
		}
		return this.#astral.get(codePoint) ?? -1;
	}

	/**
	 * Remembers the glyph a code point maps to.
	 *
	 * @param codePoint - A non-negative integer code point.
	 * @param glyph - A glyph id below 65535.
	 */
	set(codePoint: number, glyph: number): void {
		if (codePoint < 0x10000) {
			let index = codePoint >> 8;
			let page = this.#pages[index];
			if (page === undefined) {
				page = new Uint16Array(PAGE_SIZE);
				this.#pages[index] = page;
			}
			page[codePoint & 0xff] = glyph + 1;
			return;
		}
		this.#astral.set(codePoint, glyph);
	}
}

/**
 * Kerning by glyph pair in an open-addressed table of typed arrays, keyed by
 * `left * 65536 + right`. It keeps every pair it is given, as a map would, and doubles before
 * it is half full so a lookup probes one or two slots.
 */
export class PairCache {
	#keys = new Uint32Array(INITIAL_PAIR_SLOTS).fill(EMPTY_PAIR);
	#values = new Float64Array(INITIAL_PAIR_SLOTS);
	#mask = INITIAL_PAIR_SLOTS - 1;
	#size = 0;

	/**
	 * The slot that holds `key`, or the empty slot where it belongs.
	 *
	 * @param key - `left * 65536 + right`.
	 */
	#slot(key: number): number {
		let keys = this.#keys;
		let mask = this.#mask;
		let slot = Math.imul(key, 0x9e3779b1) >>> 0;
		slot = (slot ^ (slot >>> 15)) & mask;
		for (;;) {
			let found = keys[slot] as number;
			if (found === key || found === EMPTY_PAIR) return slot;
			slot = (slot + 1) & mask;
		}
	}

	/**
	 * A pair's stored kerning.
	 *
	 * @param key - `left * 65536 + right`.
	 * @returns The adjustment in font units, `NaN` when the pair has not been stored.
	 */
	get(key: number): number {
		let slot = this.#slot(key);
		return this.#keys[slot] === key ? (this.#values[slot] as number) : Number.NaN;
	}

	/**
	 * Stores a pair's kerning, growing the table first when it is half full.
	 *
	 * @param key - `left * 65536 + right`.
	 * @param value - The adjustment in font units.
	 */
	set(key: number, value: number): void {
		if ((this.#size + 1) * 2 > this.#keys.length) this.#grow();
		let slot = this.#slot(key);
		if (this.#keys[slot] === EMPTY_PAIR) this.#size++;
		this.#keys[slot] = key;
		this.#values[slot] = value;
	}

	/** Rehashes every stored pair into a table twice the size. */
	#grow(): void {
		let keys = this.#keys;
		let values = this.#values;
		this.#keys = new Uint32Array(keys.length * 2).fill(EMPTY_PAIR);
		this.#values = new Float64Array(keys.length * 2);
		this.#mask = keys.length * 2 - 1;
		for (let index = 0; index < keys.length; index++) {
			let key = keys[index] as number;
			if (key === EMPTY_PAIR) continue;
			let slot = this.#slot(key);
			this.#keys[slot] = key;
			this.#values[slot] = values[index] as number;
		}
	}
}
