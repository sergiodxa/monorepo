/**
 * Tests that the memoized lookups `Font` answers text measurement from agree with the tables
 * they cache, for every fixture font: every code point its `cmap` lists and the gaps between
 * them, every glyph's advance, every kerning pair among its Latin glyphs, and whole-line widths.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdirSync, readFileSync } from "node:fs";

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Font, FontData } from "./font.js";

import { mapCharacter, mappedCharacters } from "./cmap.js";
import { fontData } from "./font.js";
import { GlyphCache, PairCache } from "./glyph-cache.js";
import { gposPair, gposPairLookups, kernTablePair } from "./tables.js";

import { parseFont } from "./index.js";

/** The fixture folder every font below is read from. */
const FIXTURES = new URL("./fixtures/", import.meta.url);

/** The Latin code points whose glyphs are kerned against each other, U+0020–U+017F. */
const LATIN_FIRST = 0x20;
const LATIN_LAST = 0x17f;

/** Glyphs kept per font for the pair sweep, so a font with a large Latin set stays quick. */
const MAX_PAIR_GLYPHS = 300;

/** Variation selectors probed against every listed character of a font with a format 14 table. */
const SELECTORS = [0xfe00, 0xfe0e, 0xfe0f, 0xe0100, 0xe0101, 0x180b];

/** Every `.ttf`, `.otf` and `.woff` under the fixtures that `parseFont` opens, by path. */
function fixtureFonts(): [string, Font][] {
	let fonts: [string, Font][] = [];
	for (let entry of readdirSync(FIXTURES, { recursive: true, encoding: "utf8" })) {
		if (!/\.(ttf|otf|woff)$/.test(entry)) continue;
		let parsed = parseFont(readFileSync(new URL(entry, FIXTURES)));
		if (!isFailure(parsed)) fonts.push([entry, parsed.data]);
	}
	return fonts.sort(([a], [b]) => a.localeCompare(b));
}

/**
 * The glyph a code point maps to, read from `cmap` without any cache.
 *
 * @param data - The font's tables.
 * @param codePoint - A code point.
 * @param selector - A variation selector, when one follows.
 */
function referenceGlyph(data: FontData, codePoint: number, selector?: number): number {
	let glyph = mapCharacter(data.reader, data.cmap, codePoint, selector);
	return glyph < data.numGlyphs ? glyph : 0;
}

/**
 * A glyph's advance read from `hmtx` without any cache.
 *
 * @param data - The font's tables.
 * @param glyph - A glyph index the font has.
 */
function referenceAdvance(data: FontData, glyph: number): number {
	let metric = Math.min(glyph, data.numberOfHMetrics - 1);
	return data.reader.u16(data.hmtxOffset + metric * 4);
}

/**
 * A kerning lookup read from `kern` or GPOS without any cache.
 *
 * @param data - The font's tables.
 */
function referenceKerning(data: FontData): (left: number, right: number) => number {
	let { reader, kernOffset, gposOffset } = data;
	if (kernOffset !== null) return (left, right) => kernTablePair(reader, kernOffset, left, right);
	if (gposOffset === null) return () => 0;
	let lookups = gposPairLookups(reader, gposOffset);
	return (left, right) => gposPair(reader, lookups, left, right);
}

/**
 * The width `measure` answers, recomputed from the uncached lookups one code point at a time.
 *
 * @param font - The font.
 * @param text - A line without variation selectors.
 * @param size - Pixels per em.
 */
function referenceWidth(font: Font, text: string, size: number): number {
	let data = fontData(font);
	let kerning = referenceKerning(data);
	let scale = size / font.unitsPerEm;
	let pen = 0;
	let previous = -1;
	for (let character of text) {
		let glyph = referenceGlyph(data, character.codePointAt(0) ?? 0);
		if (previous >= 0) pen += kerning(previous, glyph) * scale;
		pen += referenceAdvance(data, glyph) * scale;
		previous = glyph;
	}
	return pen;
}

describe.each(fixtureFonts())("%s", (_path, font) => {
	let data = fontData(font);

	test("every listed code point and its neighbours map as the cmap does, twice", () => {
		let listed = mappedCharacters(data.reader, data.cmap);
		let probes = new Set<number>();
		for (let codePoint = 0; codePoint <= 0x2ff; codePoint++) probes.add(codePoint);
		for (let codePoint of listed) {
			probes.add(codePoint);
			probes.add(codePoint + 1);
			if (codePoint > 0) probes.add(codePoint - 1);
		}
		let mismatches: number[] = [];
		for (let pass = 0; pass < 2; pass++) {
			for (let codePoint of probes) {
				if (font.glyphIndex(codePoint) !== referenceGlyph(data, codePoint)) {
					mismatches.push(codePoint);
				}
			}
		}
		expect(mismatches).toEqual([]);
	});

	test("variation sequences pick the variant the cmap lists, and the usual glyph otherwise", () => {
		if (data.cmap.variations === null) return;
		let mismatches: string[] = [];
		for (let codePoint of mappedCharacters(data.reader, data.cmap)) {
			for (let selector of SELECTORS) {
				let expected = referenceGlyph(data, codePoint, selector);
				if (font.glyphIndex(codePoint, selector) !== expected) {
					mismatches.push(`${codePoint.toString(16)}+${selector.toString(16)}`);
				}
				if (font.glyphIndex(codePoint) !== referenceGlyph(data, codePoint)) {
					mismatches.push(codePoint.toString(16));
				}
			}
		}
		expect(mismatches).toEqual([]);
	});

	test("every glyph's advance matches hmtx, twice", () => {
		if (data.variation !== undefined) return;
		let mismatches: number[] = [];
		for (let pass = 0; pass < 2; pass++) {
			for (let glyph = 0; glyph < data.numGlyphs; glyph++) {
				if (font.advance(glyph) !== referenceAdvance(data, glyph)) mismatches.push(glyph);
			}
		}
		expect(mismatches).toEqual([]);
	});

	test("every pair of Latin glyphs kerns as the kern table or GPOS does, twice", () => {
		let glyphs = new Set<number>([0]);
		for (let codePoint = LATIN_FIRST; codePoint <= LATIN_LAST; codePoint++) {
			let glyph = referenceGlyph(data, codePoint);
			if (glyph !== 0 && glyphs.size < MAX_PAIR_GLYPHS) glyphs.add(glyph);
		}
		let kerning = referenceKerning(data);
		let mismatches: string[] = [];
		for (let pass = 0; pass < 2; pass++) {
			for (let left of glyphs) {
				for (let right of glyphs) {
					if (font.kerning(left, right) !== kerning(left, right)) {
						mismatches.push(`${left},${right}`);
					}
				}
			}
		}
		expect(mismatches).toEqual([]);
	});

	test("measure answers the width the uncached lookups add up to", () => {
		if (data.variation !== undefined) return;
		let text = "AVATAR Wolf, Toyota; “quoted” — fiancé Œuvre 1,234.50 Ŧest";
		expect(font.measure(text, 13)).toBe(referenceWidth(font, text, 13));
		expect(font.layout(text, 13).width).toBe(referenceWidth(font, text, 13));
	});
});

describe("GlyphCache", () => {
	test("answers -1 until a code point is stored", () => {
		let cache = new GlyphCache();
		expect(cache.get(65)).toBe(-1);
		cache.set(65, 0);
		expect(cache.get(65)).toBe(0);
		expect(cache.get(66)).toBe(-1);
	});

	test("stores the edges of the BMP pages and astral code points", () => {
		let cache = new GlyphCache();
		for (let [codePoint, glyph] of [
			[0, 7],
			[0xff, 65534],
			[0x100, 1],
			[0xffff, 2],
			[0x10000, 3],
			[0x10ffff, 4],
		] as const) {
			cache.set(codePoint, glyph);
			expect(cache.get(codePoint)).toBe(glyph);
		}
	});

	test("answers -1 for a negative, fractional or non-numeric code point", () => {
		let cache = new GlyphCache();
		cache.set(1, 5);
		cache.set(0xffff, 6);
		for (let codePoint of [-1, -0xffff, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
			expect(cache.get(codePoint)).toBe(-1);
		}
	});
});

describe("PairCache", () => {
	test("answers NaN until a pair is stored, and zero and negative values once it is", () => {
		let cache = new PairCache();
		expect(cache.get(0)).toBeNaN();
		cache.set(0, 0);
		cache.set(65534 * 0x10000 + 65534, -120);
		expect(cache.get(0)).toBe(0);
		expect(cache.get(65534 * 0x10000 + 65534)).toBe(-120);
	});

	test("keeps every pair as it grows past its first size", () => {
		let cache = new PairCache();
		let keys: number[] = [];
		for (let left = 0; left < 120; left++) {
			for (let right = 0; right < 120; right++) keys.push(left * 0x10000 + right);
		}
		keys.forEach((key, index) => cache.set(key, index - 7000));
		expect(keys.every((key, index) => cache.get(key) === index - 7000)).toBe(true);
		expect(cache.get(500 * 0x10000)).toBeNaN();
	});

	test("overwrites a stored pair", () => {
		let cache = new PairCache();
		cache.set(42, 1);
		cache.set(42, 2);
		expect(cache.get(42)).toBe(2);
	});
});
