/**
 * Checks the language names in Chromium, whose language data is as small as the deployed
 * server's: a language it cannot name in its own words has that name written down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { localeChoices } from "~/app/services/regional-preferences";

/** Languages called the same in English as by their own speakers. */
const SAME_IN_ENGLISH = ["af", "en", "fil"];

test("every language is named in its own words", () => {
	let english = new Intl.DisplayNames("en", { type: "language" });
	let same = localeChoices("en")
		.filter(({ value }) => !value.includes("-"))
		.filter(({ value, name }) => english.of(value) === name)
		.map(({ value }) => value);

	expect(same.sort()).toEqual(SAME_IN_ENGLISH);
});
