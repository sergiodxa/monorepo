/**
 * The whole wiki: every page has its text in both languages, every link leads to a page or to one known to
 * be missing, and the numbers of the strata are those of the engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxRow, Page } from "@sdxc/wiki";

import { describe, expect, test } from "vitest";

import { RULES } from "~/app/services/game/world/balance";
import { STRATA } from "~/app/services/game/world/types";
import { LANGUAGES } from "~/app/services/play/language";

import { wikiPages } from "./pages";
import { unwrittenIn } from "./unwritten";

const PAGES = wikiPages();

/** Every row of a page. */
function rowsOf(page: Page): InfoboxRow[] {
	return page.infobox?.groups.flatMap(({ rows }) => rows) ?? [];
}

/** Every name a page links to, from its text, its cards and its box. */
function linksOf(page: Page): string[] {
	let cards = Array.from(page.body.matchAll(/pages={(\[[^\]]*\])}/g), (match) => match[1]!);
	return [
		...cards.flatMap((list) => JSON.parse(list) as string[]),
		...[page.body, ...rowsOf(page).map(({ value }) => String(value))].flatMap((text) =>
			Array.from(text.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g), (match) => match[1]!),
		),
	];
}

/** A page of the wiki. */
function pageAt(slug: string, language: string): Page {
	return PAGES.find((page) => page.slug === slug && page.language === language)!;
}

describe.each(LANGUAGES)("the wiki in %s", (language) => {
	let pages = PAGES.filter((page) => page.language === language);

	test("has a text on every page", () => {
		for (let page of pages) expect(page.body, page.slug).not.toContain("undefined");
	});

	test("links to pages that exist or are still to be written, and lists no other", () => {
		let known = new Set(pages.flatMap(({ aliases, slug, title }) => [title, slug, ...aliases]));
		let missing = new Set(pages.flatMap(linksOf).filter((name) => !known.has(name)));
		expect(missing).toEqual(new Set(unwrittenIn(language)));
	});
});

test("every stratum has a page, whose rule at floor 75 is the engine's in full", () => {
	for (let place of STRATA) expect(pageAt(`places/${place}`, "es")).toBeDefined();
	let last = rowsOf(pageAt("places/caves", "en")).find(({ id }) => id === "rule-75");
	expect(last?.value).toBe(`${Math.round(RULES.dark * 100)}%`);
	expect(rowsOf(pageAt("places/forest", "en")).at(-1)?.value).toBe(RULES.poison.drain);
});
