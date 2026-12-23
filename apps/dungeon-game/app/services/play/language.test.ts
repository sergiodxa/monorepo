/**
 * The game speaks the player's language when it knows it, and both bundles say the same things.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import en from "~/resources/locales/en";
import es from "~/resources/locales/es";

import { chooseLanguage, translatorFor } from "./language";

describe("chooseLanguage", () => {
	test.each([
		[["es-AR", "en"], "es"],
		[["fr", "es-419"], "es"],
		[["en-GB"], "en"],
		[["ja"], "en"],
		[[], "en"],
	])("%j gives %s", (preferred, language) => {
		expect(chooseLanguage(preferred)).toBe(language);
	});
});

/** Every dotted path of a bundle that holds a text. */
function pathsOf(bundle: object, prefix = ""): string[] {
	return Object.entries(bundle).flatMap(([key, value]) =>
		typeof value === "string" ? [prefix + key] : pathsOf(value, `${prefix}${key}.`),
	);
}

test("both languages have every text", () => {
	expect(pathsOf(es)).toEqual(pathsOf(en));
	expect(translatorFor("es")("notices.slept", { day: 3 })).toContain("3");
});
