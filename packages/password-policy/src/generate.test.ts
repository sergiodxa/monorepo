/**
 * Covers generated passwords: the list they draw from keeps every word equally likely, and
 * what comes out passes the policy and reads as strong.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { isCommonPassword } from "./common.js";
import { generatePassword } from "./generate.js";
import { estimatePasswordStrength } from "./strength.js";
import { WORDS } from "./words.data.js";

describe("the word list", () => {
	test("holds 1,024 different words, so a draw favors none, each short enough to read in a field", () => {
		expect(new Set(WORDS).size).toBe(1024);
		expect(WORDS).toHaveLength(1024);
		expect(WORDS.filter((word) => !/^[a-z]{4,6}$/.test(word))).toEqual([]);
	});
});

describe("generatePassword", () => {
	test("joins five words from the list", () => {
		let words = generatePassword().split("-");

		expect(words).toHaveLength(5);
		expect(words.filter((word) => !WORDS.includes(word))).toEqual([]);
	});

	test("takes another count and separator", () => {
		expect(generatePassword({ words: 7, separator: " " }).split(" ")).toHaveLength(7);
	});

	test("refuses a count that makes no password", () => {
		for (let words of [0, -1, 2.5, Number.NaN]) {
			expect(() => generatePassword({ words })).toThrow(RangeError);
		}
	});

	test("is different, strong and uncommon every time", () => {
		let generated = Array.from({ length: 500 }, () => generatePassword());

		expect(new Set(generated).size).toBe(500);
		expect(generated.filter((it) => estimatePasswordStrength(it) !== "strong")).toEqual([]);
		expect(generated.filter(isCommonPassword)).toEqual([]);
	});

	test("reaches the whole list", () => {
		let seen = new Set(generatePassword({ words: 20_000 }).split("-"));

		expect(seen.size).toBe(1024);
	});
});
