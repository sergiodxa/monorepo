/**
 * Tests for the wiki's languages: translating with a bundled and an app's own language, and the type
 * errors that keep every language complete.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { localization, wikiTranslate } from "./define.js";
import { en } from "./en.js";
import { es } from "./es.js";
import { ENGLISH } from "./messages.js";

describe("wikiTranslate", () => {
	test("formats a message in the language it was given", () => {
		expect(wikiTranslate(en)("page.contents")).toBe("Contents");
		expect(wikiTranslate(es)("page.contents")).toBe("Contenido");
	});

	test("interpolates values", () => {
		expect(wikiTranslate(es)("page.updated", { date: "24 dic" })).toContain("24 dic");
	});

	test("translates with a language the app defines, needing no English", () => {
		let ja = localization("ja", { ...ENGLISH, infobox: { images: "画像" } });

		expect(wikiTranslate(ja)("infobox.images")).toBe("画像");
	});
});

describe("localization", () => {
	test("refuses a language with a message missing", () => {
		// @ts-expect-error -- `images` is missing
		localization("ja", { ...ENGLISH, infobox: {} });
	});

	test("refuses a message reading a value English does not provide", () => {
		// @ts-expect-error -- English provides no `name`
		localization("ja", { ...ENGLISH, infobox: { images: "{$name}" } });
	});
});
