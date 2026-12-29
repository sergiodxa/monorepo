/**
 * An amount in the bar is whole while it is short, and never says there is more than there is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Language } from "./language";

import { shortAmount } from "./amounts";
import { translatorFor } from "./language";

/** How a language writes a number. */
function writerOf(language: Language): (count: number) => string {
	let t = translatorFor(language);
	return (count) => t("amounts.whole", { count });
}

test.each([
	[0, "0"],
	[1600, "1600"],
	[99_999, "99999"],
	[100_000, "100k"],
	[125_999, "125k"],
	[999_999, "999k"],
	[1_000_000, "1M"],
	[1_099_999, "1M"],
	[12_345_678, "12,3M"],
	[99_999_999, "99,9M"],
	[123_456_789, "123M"],
	[9_999_999_999, "9999M"],
])("writes %i as %s", (count, text) => {
	expect(shortAmount(count, writerOf("es"))).toBe(text);
	expect(text.length).toBeLessThanOrEqual(5);
});

test.each([
	["en", "2.5M", "12,345,678"],
	["es", "2,5M", "12.345.678"],
] as const)("writes the decimals and the thousands as %s does", (language, short, whole) => {
	let write = writerOf(language);
	expect(shortAmount(2_500_000, write)).toBe(short);
	expect(write(12_345_678)).toBe(whole);
});
