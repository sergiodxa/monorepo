/**
 * Tests for the options a wiki refuses when the app creates it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { RoutesOptions } from "./routes/options.js";

import { en, es } from "./localization/index.js";
import { memorySource } from "./routes/fixtures/memory-source.js";
import { Wiki } from "./wiki.js";

/** Creates a wiki from the options a test changes. */
function create(options: Partial<RoutesOptions>): Wiki {
	return new Wiki({
		name: "Test Wiki",
		base: "/wiki",
		language: en,
		source: memorySource(),
		render: (_context, _document, init) => new Response(null, init),
		...options,
	});
}

describe("base", () => {
	test.each(["/", "/wiki", "/wiki/", "/games/dungeon-game/wiki.v2"])("accepts %s", (base) => {
		expect(create({ base })).toBeInstanceOf(Wiki);
	});

	test.each([
		"",
		"wiki",
		"/:game/wiki",
		"/wiki/*rest",
		"/wiki(/docs)",
		"/a//b",
		"/../wiki",
		"/a?b",
	])("refuses %j", (base) => {
		expect(() => create({ base })).toThrow("must be a fixed path");
	});
});

describe("languages", () => {
	test("refuses a repeated code, whatever its case", () => {
		expect(() => create({ translations: [es, es] })).toThrow('"es" more than once');
		expect(() => create({ translations: [{ ...en, code: "EN" }] })).toThrow("more than once");
	});

	test("refuses a malformed code", () => {
		expect(() => create({ translations: [{ ...es, code: "es/ar" }] })).toThrow("invalid code");
	});
});
