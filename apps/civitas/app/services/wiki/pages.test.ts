/**
 * The whole wiki: every text asks only for what the engine has, every page is written in both languages, and
 * everything the engine adds to one says something.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxRow, Page } from "@sdxc/wiki";

import { expect, test } from "vitest";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { LANGUAGES } from "~/resources/components/game/language";

import { CATALOG } from "./catalog";
import { wikiPages } from "./pages";
import { WRITING } from "./words";

const PAGES = await wikiPages();

/** Every row of a page. */
function rowsOf(page: Page): InfoboxRow[] {
	return page.infobox?.groups.flatMap(({ rows }) => rows) ?? [];
}

test("every page is in every language", () => {
	let [english, spanish] = LANGUAGES.map((language) =>
		PAGES.filter((page) => page.language === language)
			.map(({ slug }) => slug)
			.sort(),
	);
	expect(spanish).toEqual(english);
});

test("no text shows a number that failed", () => {
	for (let page of PAGES) {
		let said = [page.title, page.body, ...rowsOf(page).map(({ value }) => String(value))];
		expect(said.join("\n"), page.slug).not.toMatch(/undefined|NaN|Infinity|\{\{|\[object/);
	}
});

test.each(LANGUAGES)("the engine's catalogs have a name for everything in %s", (language) => {
	for (let [slug, entryOf] of CATALOG) {
		let { infobox, title } = entryOf(WRITING[language]);
		let rows = infobox?.groups.flatMap((group) => group.rows) ?? [];
		expect(title, slug).not.toMatch(/^[a-z-]+$|\{/);
		for (let { id, label } of rows) expect(label, `${slug} ${id}`).not.toMatch(/\{|^$/);
	}
});

test("every picture of a building can be drawn", () => {
	for (let page of PAGES) {
		for (let [, id] of JSON.stringify(page).matchAll(/\/images\/buildings\/([\w-]+)\.svg/g)) {
			expect(Object.keys(BUILDING_TYPES), page.slug).toContain(id);
		}
	}
});
