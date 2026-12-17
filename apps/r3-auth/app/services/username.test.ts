/**
 * Tests of the username rule: what is accepted, and what names from elsewhere become.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { isUsername, toUsername } from "~/app/services/username";

describe("isUsername", () => {
	test.each(["ada", "ada-lovelace", "ada1815", "7"])("accepts %j", (value) => {
		expect(isUsername(value)).toBe(true);
	});

	test.each([
		"",
		"Ada",
		"ada/lovelace",
		"ada lovelace",
		"ada_lovelace",
		"ada.lovelace",
		"..",
		"-ada",
		"ada-",
		"ada--lovelace",
		"ada?x=1",
		"ada%2F",
		"adá",
		"аda",
		"ada\n",
		"a".repeat(81),
	])("refuses %j", (value) => {
		expect(isUsername(value)).toBe(false);
	});
});

test.each([
	["SergioXDA", "sergioxda"],
	["Jane.Doe_news", "jane-doe-news"],
	["--ada--", "ada"],
	["日本", ""],
	[`${"a".repeat(79)}-b`, "a".repeat(79)],
])("toUsername turns %j into %j", (value, expected) => {
	expect(toUsername(value)).toBe(expected);
});
