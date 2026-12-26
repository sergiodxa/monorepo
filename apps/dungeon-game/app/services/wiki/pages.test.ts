/**
 * The whole wiki: every entry of the game's catalogs has a page with its text in both languages, every link
 * leads to a page, every picture exists, and the numbers are those of the engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxRow, Page } from "@sdxc/wiki";

import { describe, expect, test } from "vitest";

import { ALLIES } from "~/app/services/game/allies/kinds/index";
import { SKILL_IDS } from "~/app/services/game/growth/skills";
import { UNIQUE_SKILLS } from "~/app/services/game/growth/types";
import { namesInUse } from "~/app/services/game/magic/objects";
import { SPELLS } from "~/app/services/game/magic/spells";
import { GODS, UNIQUES, WEAPON_KINDS } from "~/app/services/game/types";
import { RULES } from "~/app/services/game/world/balance";
import { STRATA } from "~/app/services/game/world/types";
import { LANGUAGES } from "~/app/services/play/language";
import { whenObjectsAreUsed } from "~/app/test/objects";

import { CATALOG } from "./catalog";
import { ITEM_PICTURES } from "./item-pictures";
import { wikiPages } from "./pages";
import { fileOf, textOf, writtenFiles } from "./texts";
import { WORDS } from "./words";

const PAGES = wikiPages();

/** The wiki once some branch of magic uses each object, with the pieces that wait for one. */
const COMPLETE = whenObjectsAreUsed(wikiPages);

/** Where the pages of the categories are, whose texts are in the locales. */
const MADE = "-/category/";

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
			Array.from(text.matchAll(/\[\[([^\]|\\]+)(?:\\?\|[^\]]+)?\]\]/g), (match) => match[1]!),
		),
	];
}

/** A page of the wiki. */
function pageAt(slug: string, language: string): Page {
	return PAGES.find((page) => page.slug === slug && page.language === language)!;
}

describe.each(
	LANGUAGES.flatMap((language) => [
		{ language, name: "today", all: PAGES },
		{ language, name: "with every object in use", all: COMPLETE },
	]),
)("the wiki in $language, $name", ({ all, language }) => {
	let pages = all.filter((page) => page.language === language);
	/** The pages a link finds by their names; one of a category is found by its address alone. */
	let named = pages.filter(({ slug }) => !slug.startsWith(MADE));

	test("has a text written for every page", () => {
		let unwritten = pages
			.filter(({ slug }) => !slug.startsWith(MADE) && textOf(slug, language).trim() === "")
			.map(({ slug }) => `Write ${fileOf(slug, language)}`);
		expect(unwritten).toEqual([]);
	});

	test("asks the engine only for numbers it has", () => {
		for (let { body, slug } of pages) {
			expect(body, slug).not.toMatch(/undefined|NaN|\{\{/);
		}
	});

	test("links only to pages that exist", () => {
		let known = new Set(named.flatMap(({ aliases, slug, title }) => [title, slug, ...aliases]));
		let missing = pages.flatMap((page) =>
			linksOf(page)
				.filter((name) => !known.has(name))
				.map((name) => `${page.slug} links to ${name}`),
		);
		expect(missing).toEqual([]);
	});

	test("answers each name with a single page", () => {
		let names = named.flatMap(({ aliases, title }) => [title, ...aliases]);
		let repeated = names.filter((name, index) => names.indexOf(name) !== index);
		expect(repeated).toEqual([]);
	});

	test("tells the damage of each ally's own blows, whatever its branch", () => {
		let rows = pages.flatMap(({ body }) => body.split("\n")).filter((row) => row.startsWith("|"));
		let { types } = WORDS[language].game.weaknesses;
		let { spells } = WORDS[language].game.magic;
		for (let { damage, spell } of Object.values(ALLIES)) {
			let named = types[damage].toLowerCase();
			let row = rows.find((one) => one.toLowerCase().startsWith(`| ${named} `));
			expect(row, spell).toContain(`[[${spells[spell].name}]]`);
		}
	});

	test("describes every category its pages are in", () => {
		let known = new Set(pages.map(({ slug }) => slug));
		let used = new Set(pages.flatMap(({ categories }) => categories));
		for (let category of used) expect(known, category).toContain(`${MADE}${category}`);
	});
});

test("every weapon, spell and god of the game has a page", () => {
	let slugs = [
		...WEAPON_KINDS.map((kind) => `weapons/${kind}`),
		...SPELLS.map((spell) => `magic/${spell}`),
		...GODS.map((god) => `gods/${god}`),
	];
	for (let slug of slugs) expect([...CATALOG.keys()]).toContain(slug);
	for (let slug of slugs) expect(pageAt(slug, "es"), slug).toBeDefined();
});

test("everybody with a name and every named piece of the game has a page", () => {
	let titles = new Set(
		COMPLETE.filter(({ language }) => language === "es").map(({ title }) => title),
	);
	let { economy, items, people, story, trade } = WORDS.es.game;
	let keepers = [...Object.values(trade.keepers), ...Object.values(economy.keepers)];
	let names = [...Object.values(people), ...keepers].map(({ name }) => name);
	for (let name of [...names, story.name, ...Object.values(items.uniques)]) {
		expect(titles, name).toContain(name);
	}
});

test("every fragment and every secret of the Guild is told in the wiki", () => {
	let { fragments, truths } = WORDS.es.game.story;
	let told = pageAt("story/fragments", "es").body;
	let secrets = pageAt("story/guild-secrets", "es").body;
	for (let [id, { text }] of Object.entries(fragments)) expect(told, id).toContain(text);
	for (let [id, text] of Object.entries(truths)) expect(secrets, id).toContain(text);
});

test.each(LANGUAGES)("every skill is in the lists of the wiki in %s", (language) => {
	let { names } = WORDS[language].game.growth;
	let [skills, uniques] = ["skills", "unique-skills"].map((slug) => {
		return pageAt(`character/${slug}`, language).body;
	});
	for (let id of SKILL_IDS) expect(skills).toContain(`| ${names[id].name} |`);
	for (let id of UNIQUE_SKILLS) expect(uniques).toContain(`| ${names[id].name} |`);
});

test("every file is the text of a page", () => {
	let asked = new Set(COMPLETE.map(({ language, slug }) => fileOf(slug, language as "en")));
	expect(writtenFiles().filter((file) => !asked.has(file))).toEqual([]);
});

test("the pieces of an object no branch uses have no page and are in no list until one does", () => {
	let { uniques } = WORDS.en.game.items;
	let waiting = UNIQUES.filter((unique) => !namesInUse().includes(unique));
	for (let unique of waiting) {
		let about = (pages: Page[]) => pages.filter(({ title }) => title === uniques[unique]).length;
		expect([about(PAGES), about(COMPLETE)], unique).toEqual([0, expect.any(Number)]);
		expect(about(COMPLETE), unique).toBeGreaterThan(0);
		expect(JSON.stringify(PAGES), unique).not.toContain(uniques[unique]);
	}
});

test("every picture of an item can be drawn", () => {
	for (let { body, icon, infobox, slug } of COMPLETE) {
		let said = JSON.stringify([body, icon, infobox]);
		for (let [, item] of said.matchAll(/\/images\/items\/([\w-]+)\.png/g)) {
			expect(ITEM_PICTURES, slug).toContain(item);
		}
	}
});

test("every stratum has a page, whose rule at floor 75 is the engine's in full", () => {
	for (let place of STRATA) expect(pageAt(`places/${place}`, "es")).toBeDefined();
	let last = rowsOf(pageAt("places/caves", "en")).find(({ id }) => id === "rule-75");
	expect(last?.value).toBe(`${Math.round(RULES.dark * 100)}%`);
	expect(rowsOf(pageAt("places/forest", "en")).at(-1)?.value).toBe(RULES.poison.drain);
});
