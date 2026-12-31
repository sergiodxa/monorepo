/**
 * Everything the player reads is written with drawn letters, so a new text in a bundle fails here when
 * it needs one nobody has drawn, and the font has to be one a browser accepts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { describe, expect, test } from "vitest";

import en from "~/resources/locales/en";
import es from "~/resources/locales/es";

import { LETTERS, undrawn } from "./pixel-font";
import { EM, LINE, outlinesOf, writeFont } from "./true-type";

/** The texts a message can show: one for each of its variants, or the message itself. */
function variantsOf(message: string): string[] {
	if (!message.startsWith(".input")) return [message];
	return [...message.matchAll(/\{\{((?:\{\$\w+\}|[^{}])*)\}\}/g)].map(([, text]) => text!);
}

/** Every text of a bundle, without the names of what goes in its gaps. */
function textsOf(bundle: object): string[] {
	return Object.values(bundle).flatMap((value: string | object) =>
		typeof value === "string"
			? variantsOf(value).map((text) => text.replaceAll(/\{\$\w+\}/g, ""))
			: textsOf(value),
	);
}

/** The tables of a font by their name. */
function tablesOf(font: Uint8Array<ArrayBuffer>): Map<string, DataView> {
	let index = new DataView(font.buffer);
	let tables = new Map<string, DataView>();
	for (let entry = 0; entry < index.getUint16(4); entry++) {
		let at = 12 + entry * 16;
		let tag = String.fromCharCode(...font.slice(at, at + 4));
		tables.set(tag, new DataView(font.buffer, index.getUint32(at + 8), index.getUint32(at + 12)));
	}
	return tables;
}

test.each([
	["English", en],
	["Spanish", es],
])("every text in %s can be written", (_, bundle) => {
	for (let text of textsOf(bundle)) expect(undrawn(text), text).toEqual([]);
});

test("the capitals the title is written with are drawn too", () => {
	for (let { title } of [en, es]) {
		for (let text of [title.continue, title.new, title.options]) {
			expect(undrawn(text.toUpperCase())).toEqual([]);
		}
	}
});

test("a character without a drawing is named", () => {
	expect(undrawn("año ß")).toEqual(["ß"]);
});

test("every letter stays inside its line", () => {
	for (let [letter, { anchor, height }] of LETTERS) {
		expect(anchor.y, letter).toBeLessThanOrEqual(LINE.above);
		expect(height - anchor.y, letter).toBeLessThanOrEqual(LINE.below);
	}
});

/** A drawing that stands on the baseline. */
function standing(...rows: string[]): Bitmap<"ink"> {
	let palettes = { default: { ink: "#ffffff" } };
	return Bitmap.parse(rows, { palettes, keys: { "#": "ink" }, anchor: { x: 0, y: rows.length } });
}

describe("outlinesOf", () => {
	test("joins the pixels of a stroke in one outline with only its corners", () => {
		expect(outlinesOf(standing("#", "#", "#"))).toHaveLength(1);
		expect(outlinesOf(standing("#", "#", "#"))[0]).toHaveLength(4);
	});

	test("a hole has an outline of its own", () => {
		expect(outlinesOf(standing("###", "#.#", "###"))).toHaveLength(2);
	});
});

describe("writeFont", () => {
	let font = writeFont("Test", LETTERS);
	let tables = tablesOf(font);

	test("has every table a browser asks for, in order", () => {
		expect([...tables.keys()]).toEqual([
			"OS/2",
			"cmap",
			"glyf",
			"head",
			"hhea",
			"hmtx",
			"loca",
			"maxp",
			"name",
			"post",
		]);
		expect(tables.get("OS/2")!.byteLength).toBe(96);
		expect(tables.get("head")!.byteLength).toBe(54);
		expect(tables.get("hhea")!.byteLength).toBe(36);
		expect(tables.get("maxp")!.byteLength).toBe(32);
	});

	test("its numbers add up to the sum that marks a whole font", () => {
		let view = new DataView(font.buffer);
		let sum = 0;
		for (let at = 0; at < font.length; at += 4) sum = (sum + view.getUint32(at)) >>> 0;
		expect(sum).toBe(0xb1b0afba);
	});

	test("a line is as tall as the letters and what hangs from them", () => {
		let pixel = tables.get("head")!.getUint16(18) / EM;
		expect(tables.get("hhea")!.getInt16(4)).toBe(LINE.above * pixel);
		expect(tables.get("hhea")!.getInt16(6)).toBe(-LINE.below * pixel);
	});
});
