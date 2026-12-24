/**
 * Tests for the headings of ordered lists, whose letters are those of the language and not of the names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { groupByLetter } from "./group-by-letter.js";

/** The names under each heading. */
function grouped(language: string, names: string[]): [string | null, string[]][] {
	let entries = names.map((label) => ({
		order: label,
		entry: { label, href: "", icon: null, language, excerpt: null },
	}));
	return groupByLetter(entries, language).map(({ title, entries: found }) => [
		title,
		found.map((entry) => entry.label),
	]);
}

test("puts letters with an accent under the plain one", () => {
	expect(grouped("en", ["Eagle", "Élan", "elf", "Ore", "Øre"])).toEqual([
		["E", ["Eagle", "Élan", "elf"]],
		["O", ["Ore", "Øre"]],
	]);
});

test("keeps apart the letters a language counts as its own", () => {
	expect(grouped("es", ["Nube", "Ñandú"])).toEqual([
		["N", ["Nube"]],
		["Ñ", ["Ñandú"]],
	]);
	expect(grouped("en", ["Ñandú", "Nube"])).toEqual([["N", ["Ñandú", "Nube"]]]);
	expect(grouped("sv", ["Zon", "Ärta"])).toEqual([
		["Z", ["Zon"]],
		["Ä", ["Ärta"]],
	]);
});

test("puts digits and symbols under one heading", () => {
	expect(grouped("en", ["¿Who?", "“Boo”", "7 keys", "Axe"])).toEqual([
		["#", ["¿Who?", "“Boo”", "7 keys"]],
		["A", ["Axe"]],
	]);
});

test("joins the Japanese syllables one sound is written with", () => {
	expect(grouped("ja", ["かぎ", "ガス", "き"])).toEqual([
		["か", ["かぎ", "ガス"]],
		["き", ["き"]],
	]);
});

test("gives no heading to names in Chinese characters", () => {
	expect(grouped("ja", ["あめ", "洞窟", "骸骨"])).toEqual([
		[null, ["洞窟", "骸骨"]],
		["あ", ["あめ"]],
	]);
});

test("puts Korean syllables under their first consonant", () => {
	expect(grouped("ko", ["가방", "곰", "나무"]).map(([, names]) => names)).toEqual([
		["가방", "곰"],
		["나무"],
	]);
});

test("answers nothing for an empty list", () => {
	expect(grouped("en", [])).toEqual([]);
});
