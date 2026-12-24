/**
 * Tests for a whole wiki, from its pages to its HTML, and for the options it refuses when the app creates it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DOMDocument } from "@sdxc/html/document";

import { renderToString } from "@remix-run/component/server";
import { createRouter } from "@remix-run/fetch-router";
import { parseDocument } from "@sdxc/html/document";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { WikiDocument, WikiOptions } from "./contracts.js";
import type { Page } from "./types.js";

import { en, es } from "./localization/index.js";
import { memorySource } from "./routes/fixtures/memory-source.js";
import { fromPages } from "./source/from-pages.js";
import { banner } from "./theme/banner.js";
import { Wiki } from "./wiki.js";

/** Creates a wiki from the options a test changes. */
function create(options: Partial<WikiOptions>): Wiki {
	return new Wiki({
		name: "Test Wiki",
		base: "/wiki",
		language: en,
		source: memorySource(),
		render: (_context, _document, init) => new Response(null, init),
		...options,
	});
}

test("answers a page drawn with its theme, its menu and its neighbors", async () => {
	let router = createRouter();
	let documents: WikiDocument[] = [];
	let enemy = (slug: string, title: string, language: string): Page => ({
		slug,
		title,
		language,
		body: 'It waits in [[The caves]].\n\n<cards pages={["Wolf", "Nobody"]} />',
		categories: ["The caves"],
		aliases: [],
		group: "The caves",
		color: "#e9b44c",
		icon: `/${slug}.png`,
		spoiler: false,
		infobox: {
			groups: [
				{ rows: [{ id: "life", label: "Life", value: "[[Wolf|3]]", highlight: true }] },
				{ spoiler: true, rows: [{ id: "late", label: "Late", value: 9, highlight: true }] },
			],
		},
	});
	let caves = (title: string, language: string): Page => ({
		...enemy("caves", title, language),
		categories: [],
		infobox: undefined,
	});
	let pages = [
		enemy("skeleton", "Skeleton", "en"),
		enemy("wolf", "Wolf", "en"),
		enemy("wolf", "Lobo", "es"),
		{ ...enemy("lich", "Lich", "en"), spoiler: true },
		caves("The caves", "en"),
		caves("Las cuevas", "es"),
	];
	create({
		translations: [es],
		source: fromPages(() => pages, { language: "en" }),
		menu: ["The caves", "Not written"],
		theme: banner(),
		async render(_context, document, init) {
			documents.push(document);
			return new Response(await renderToString(document.body), init);
		},
	}).map(router);

	let response = await router.fetch("https://game.com/wiki/es/wolf");
	let body = unwrap(parseDocument(await response.text()));

	expect(response.status).toBe(200);
	expect(documents[0]?.stylesheet).toContain("--wiki-accent: #e9b44c");
	expect(texts(body, ".wiki-menu li:not(.wiki-browse) a")).toEqual(["Las cuevas"]);
	expect(texts(body, ".wiki-siblings li")).toEqual(["Lobo", "Skeleton"]);
	expect(texts(body, ".wiki-siblings [aria-current]")).toEqual(["Lobo"]);
	expect(texts(body, ".wiki-siblings-title")).toEqual(["Las cuevas"]);
	expect(texts(body, ".wiki-facts div")).toEqual(["Life3"]);
	expect(texts(body, "[data-wiki-card]")).toEqual(["Lobo"]);

	let missing = await router.fetch("https://game.com/wiki/nobody");
	expect(missing.status).toBe(404);
	expect(await missing.text()).toContain("The caves");
});

/** The text of every element a selector finds. */
function texts(document: DOMDocument, selector: string): string[] {
	return Array.from(
		document.querySelectorAll(selector),
		(element) => element.textContent?.trim() ?? "",
	);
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
