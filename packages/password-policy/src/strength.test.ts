/**
 * Covers the strength reading: length carries it, predictable runs and repeats add nothing,
 * and a password built from the account reads as weak however long it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { estimatePasswordStrength } from "./strength.js";

describe("estimatePasswordStrength", () => {
	test.each([
		["", "weak"],
		["password123", "weak"],
		["Password123!", "weak"],
		["aaaaaaaaaaaaaaaaaaaaaaaa", "weak"],
		["abcdefghijklmnopqrstuvwxyz", "weak"],
		["qwertyuiopasdfghjkl", "weak"],
		["passpasspasspasspass", "weak"],
		["9876543210123456789", "weak"],
		["green tea 4 two", "fair"],
		["x9$Kw2!mZp7&Lc", "fair"],
		["correct horse battery", "strong"],
		["x9$Kw2!mZp7&LcR5v", "strong"],
	])("reads %j as %s", (candidate, strength) => {
		expect(estimatePasswordStrength(candidate)).toBe(strength);
	});

	test("reads a long password built from the account as weak", () => {
		let identifiers = ["jane.doe@example.com"];

		expect(estimatePasswordStrength("jane.doe walks the dog", { identifiers })).toBe("weak");
	});

	test("counts an emoji as one character", () => {
		expect(estimatePasswordStrength("🐙🌵🚲🎷🧀🪐")).toBe("weak");
	});
});
