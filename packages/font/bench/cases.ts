/**
 * Every case the font benchmarks time, against opentype.js and fontkit on the same faces and
 * text: character-to-glyph lookup, line widths with pair kerning, full shaping, and opening a
 * font to measure one line. `vp test bench` reads this list, in the shape the image codecs' runner reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Font as FontkitFont } from "fontkit";

import { unwrap } from "@sdxc/result";
import * as fontkit from "fontkit";
import * as opentype from "opentype.js";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { parseFont } from "../src/index.js";
import { shape } from "../src/shaping/index.js";

import type { BenchFont } from "./fixtures.js";

import { fonts, LINES, SIZE, TEXTS } from "./fixtures.js";

/** The widths of two libraries agree when they differ by less than this share of the total. */
const WIDTH_TOLERANCE = 0.005;

/**
 * The text every glyph-lookup case maps one code point at a time: all three mixes, ten times
 * over, about a page and a half of an invoice.
 */
const LOOKUP_TEXT = `${TEXTS.latin} ${TEXTS.digits} ${TEXTS.accented} `.repeat(10);

/** A face opened by each library from its own copy of the bytes. */
interface Opened {
	sdxc: ReturnType<typeof open>;
	opentype: opentype.Font;
	fontkit: FontkitFont;
}

/** Opens a face with this package, failing the case when it cannot read the file. */
function open(bytes: Uint8Array) {
	return unwrap(parseFont(bytes));
}

/** Opens one face with every library. */
function openAll(face: BenchFont): Opened {
	let { bytes } = face;
	return {
		sdxc: open(bytes.slice()),
		opentype: opentype.parse(bytes.slice().buffer),
		fontkit: fontkit.create(Buffer.from(bytes)) as FontkitFont,
	};
}

/**
 * Looks up the glyph of every code point in the mixed text, as a renderer does before it
 * measures or draws: `glyphIndex`, `charToGlyphIndex` and `glyphForCodePoint`. Each library
 * answers the ids it found, and every id must match this package's.
 */
function lookupCase(face: BenchFont): BenchCase {
	return defineCase({
		name: `glyph ids, ${face.name}`,
		input: () => {
			let codePoints = Array.from(LOOKUP_TEXT, (character) => character.codePointAt(0) ?? 0);
			let characters = Array.from(LOOKUP_TEXT);
			return { ...openAll(face), codePoints, characters };
		},
		libraries: [
			{
				name: "@sdxc/font",
				run: ({ sdxc, codePoints }) => {
					let ids = new Uint16Array(codePoints.length);
					for (let index = 0; index < codePoints.length; index++) {
						ids[index] = sdxc.glyphIndex(codePoints[index] ?? 0);
					}
					return ids;
				},
			},
			{
				name: "opentype.js",
				package: "opentype.js",
				run: (input) => {
					let ids = new Uint16Array(input.characters.length);
					for (let index = 0; index < input.characters.length; index++) {
						ids[index] = input.opentype.charToGlyphIndex(input.characters[index] ?? "") ?? 0;
					}
					return ids;
				},
			},
			{
				name: "fontkit",
				package: "fontkit",
				run: (input) => {
					let ids = new Uint16Array(input.codePoints.length);
					for (let index = 0; index < input.codePoints.length; index++) {
						ids[index] = input.fontkit.glyphForCodePoint(input.codePoints[index] ?? 0).id;
					}
					return ids;
				},
			},
		],
	});
}

/**
 * Measures every line of the invoice at 12 px with pair kerning and no ligatures, the work a
 * paragraph wrapper repeats: `measure`, `getAdvanceWidth`, and fontkit's `layout`, which shapes
 * the line through GSUB and GPOS since it has no lighter path. Answers the summed width.
 */
function measureCase(face: BenchFont): BenchCase {
	return defineCase({
		name: `measure lines, ${face.name}`,
		input: () => openAll(face),
		libraries: [
			{
				name: "@sdxc/font",
				run: ({ sdxc }) => {
					let total = 0;
					for (let line of LINES) total += sdxc.measure(line, SIZE);
					return total;
				},
			},
			{
				name: "opentype.js",
				package: "opentype.js",
				run: (input) => {
					let total = 0;
					let options = { kerning: true, features: { liga: false, rlig: false } };
					for (let line of LINES) total += input.opentype.getAdvanceWidth(line, SIZE, options);
					return total;
				},
			},
			{
				name: "fontkit",
				package: "fontkit",
				run: (input) => {
					let total = 0;
					let scale = SIZE / input.fontkit.unitsPerEm;
					for (let line of LINES) {
						total += input.fontkit.layout(line, { liga: false }).advanceWidth * scale;
					}
					return total;
				},
			},
		],
	});
}

/**
 * Shapes the Latin paragraph with the font's default features, ligatures and kerning included:
 * `shape` from `@sdxc/font/shaping` against fontkit's `layout`. Answers the advance width.
 */
function shapeCase(face: BenchFont): BenchCase {
	return defineCase({
		name: `shape paragraph, ${face.name}`,
		input: () => openAll(face),
		libraries: [
			{ name: "@sdxc/font", run: ({ sdxc }) => shape(sdxc, TEXTS.latin).advanceWidth },
			{
				name: "fontkit",
				package: "fontkit",
				run: (input) => input.fontkit.layout(TEXTS.latin).advanceWidth,
			},
		],
	});
}

/**
 * Opens the face from its bytes and measures one line, the cost of a request that renders a
 * single label with a font it has not cached.
 */
function openCase(face: BenchFont): BenchCase {
	let line = LINES[0] ?? "";
	return defineCase({
		name: `open and measure a line, ${face.name}`,
		input: () => ({ bytes: face.bytes, buffer: Buffer.from(face.bytes) }),
		libraries: [
			{ name: "@sdxc/font", run: ({ bytes }) => open(bytes).measure(line, SIZE) },
			{
				name: "opentype.js",
				package: "opentype.js",
				run: ({ bytes }) =>
					opentype
						.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
						.getAdvanceWidth(line, SIZE, { kerning: true, features: { liga: false, rlig: false } }),
			},
			{
				name: "fontkit",
				package: "fontkit",
				run: ({ buffer }) => {
					let font = fontkit.create(buffer) as FontkitFont;
					return (font.layout(line, { liga: false }).advanceWidth * SIZE) / font.unitsPerEm;
				},
			},
		],
	});
}

/**
 * Whether two outputs agree: glyph ids exactly, widths within `WIDTH_TOLERANCE`, since each
 * library resolves a font with both `kern` and GPOS kerning its own way.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (output instanceof Uint16Array && reference instanceof Uint16Array) {
		let mismatch = output.findIndex((id, index) => id !== reference[index]);
		return mismatch < 0 ? undefined : `glyph ${mismatch} differs`;
	}
	if (typeof output === "number" && typeof reference === "number") {
		let difference = Math.abs(output - reference) / Math.max(Math.abs(reference), 1);
		return difference < WIDTH_TOLERANCE ? undefined : "width differs";
	}
	return "unexpected output";
}

/** The cases, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: fonts().flatMap((face, index) => [
		lookupCase(face),
		measureCase(face),
		...(index === 0 ? [shapeCase(face), openCase(face)] : []),
	]),
	verify,
};
