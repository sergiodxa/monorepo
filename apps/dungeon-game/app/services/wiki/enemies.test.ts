/**
 * The pages of the enemies: one for every species in both languages, with the numbers the engine plays with,
 * a text written for each, and links that lead somewhere or are known to be missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdirSync, readFileSync } from "node:fs";

import type { InfoboxRow, Page } from "@sdxc/wiki";

import { describe, expect, test } from "vitest";

import type { FoeSpecies } from "~/app/services/game/types";
import type { Language } from "~/app/services/play/language";

import { phasesOf } from "~/app/services/game/foes/adventurer";
import { isBoss } from "~/app/services/game/foes/bosses";
import { createFoe } from "~/app/services/game/foes/create";
import { SPECIES as STATS } from "~/app/services/game/foes/species";
import { powerOf, toughnessOf } from "~/app/services/game/foes/state";
import { GODS, SPECIES } from "~/app/services/game/types";
import { STRATA } from "~/app/services/game/world/types";
import { LANGUAGES } from "~/app/services/play/language";

import { ENEMIES, enemyPages, floorOf, ROLE_CATEGORIES } from "./enemies";
import { unwrittenIn } from "./unwritten";
import { rounded, WORDS } from "./words";

/** Where the texts of each language are. */
const TEXTS: Readonly<Record<Language, URL>> = {
	en: new URL("../../../wiki/content/enemies/", import.meta.url),
	es: new URL("../../../wiki/content/es/enemies/", import.meta.url),
};

/** Reads the text of an enemy. */
function textOf(species: FoeSpecies, language: Language): string {
	return readFileSync(new URL(`${species}.md`, TEXTS[language]), "utf8");
}

const PAGES = enemyPages(textOf);

/** The page of an enemy. */
function pageOf(species: FoeSpecies, language: Language): Page {
	let slug = `enemies/${species}`;
	return PAGES.find((page) => page.slug === slug && page.language === language)!;
}

/** Every row of a page. */
function rowsOf(page: Page): InfoboxRow[] {
	return page.infobox!.groups.flatMap(({ rows }) => rows);
}

/** The value of a row of a page, by its id. */
function valueOf(page: Page, id: string): InfoboxRow["value"] | undefined {
	return rowsOf(page).find((row) => row.id === id)?.value;
}

/** The names a text links to. */
function linksIn(text: string): string[] {
	return Array.from(text.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g), (match) => match[1]!);
}

/** Every name a page links to, from its text and from its box. */
function linksOf(page: Page): string[] {
	return [page.body, ...rowsOf(page).map(({ value }) => String(value))].flatMap(linksIn);
}

describe.each(LANGUAGES)("the pages in %s", (language) => {
	let pages = PAGES.filter((page) => page.language === language);

	test("are one for every species, each with a title and a text of its own", () => {
		expect(pages.map(({ slug }) => slug)).toEqual(SPECIES.map((species) => `enemies/${species}`));
		expect(new Set(pages.map(({ title }) => title)).size).toBe(SPECIES.length);
		for (let page of pages) expect(page.body.length, page.slug).toBeGreaterThan(300);
	});

	test("have no text for an enemy that does not exist", () => {
		expect(new Set(readdirSync(TEXTS[language]))).toEqual(
			new Set(SPECIES.map((species) => `${species}.md`)),
		);
	});

	test("answer each name with a single page", () => {
		let names = pages.flatMap(({ aliases, title }) => [title, ...aliases]);
		expect(new Set(names).size).toBe(names.length);
	});

	test("link to pages that exist or are still to be written, and list no other", () => {
		let known = new Set(pages.flatMap(({ aliases, title }) => [title, ...aliases]));
		let missing = new Set(pages.flatMap(linksOf).filter((name) => !known.has(name)));
		expect(missing).toEqual(new Set(unwrittenIn(language)));
	});

	test("name every attack in the words of the wiki", () => {
		let ids = SPECIES.flatMap((species) => {
			let { moves, phases = [] } = STATS[species];
			return [...moves, ...phases.flatMap((phase) => phase.moves)].map(({ id }) => id);
		});
		let styles = GODS.flatMap((god) => phasesOf(god).flatMap(({ moves }) => moves));
		for (let id of [...ids, ...styles.map((move) => move.id)]) {
			expect(WORDS[language].wiki.attacks, id).toHaveProperty([id]);
		}
	});

	test.each(SPECIES)("open and close the spoilers of %s", (species) => {
		let { body } = pageOf(species, language);
		expect(body.split("<spoiler>").length).toBe(body.split("</spoiler>").length);
	});
});

describe.each(SPECIES)("the numbers of %s", (species) => {
	let page = pageOf(species, "en");
	let stats = STATS[species];
	let foe = createFoe(1, species, { x: 0, y: 0 }, { floor: floorOf(species) });

	test("are those of the engine", () => {
		expect(valueOf(page, "life")).toBe(stats.life);
		expect(valueOf(page, "speed")).toBe(stats.speed);
		expect(valueOf(page, "sight")).toBe(stats.sight);
		expect(valueOf(page, "power")).toBe(rounded(powerOf(foe)));
		expect(valueOf(page, "protection")).toBe(rounded(foe.armor.protection * toughnessOf(foe)));
		expect(valueOf(page, "shield") !== undefined).toBe(stats.shield !== undefined);
	});

	test("grow with its strength and with depth as in the engine", () => {
		let at = { x: 0, y: 0 };
		let strong = createFoe(1, species, at, { strong: true });
		let isCommon = !isBoss(species);
		expect(valueOf(page, "strong-life")).toBe(isCommon ? strong.life : undefined);
		expect(valueOf(page, "strong-power")).toBe(isCommon ? rounded(powerOf(strong)) : undefined);
		let deep = rounded(powerOf(createFoe(1, species, at, { floor: 44 })));
		expect(valueOf(page, "power-44")).toBe(species === "forerunner" ? undefined : deep);
	});

	test("tell every attack of its fight", () => {
		let fights = isBoss(species) ? (stats.phases ?? []).slice(1) : [];
		let later = fights.flatMap(({ moves }, index) =>
			moves.map((move) => ({ move, before: `phase-${index + 2}-` })),
		);
		let first = stats.moves.map((move) => ({ move, before: "" }));
		let styles = GODS.flatMap((god) =>
			phasesOf(god).flatMap(({ moves }) => moves.map((move) => ({ move, before: `${god}-` }))),
		);
		for (let { before, move } of species === "forerunner" ? styles : [...first, ...later]) {
			let start = `${before}${move.id}`;
			expect(valueOf(page, `${start}-warning`), start).toBe(move.windup);
			expect(valueOf(page, `${start}-pause`), start).toBe(move.rest);
			expect(valueOf(page, `${start}-stamina`), start).toBe(move.cost);
			let power = move.kind === "call" ? undefined : rounded(powerOf(foe, move));
			expect(valueOf(page, `${start}-power`), start).toBe(power);
		}
	});

	test("have the same rows in every language, each once", () => {
		let ids = rowsOf(page).map(({ id }) => id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(rowsOf(pageOf(species, "es")).map(({ id }) => id)).toEqual(ids);
	});

	test("have a title on every group that starts closed", () => {
		for (let { collapsed, title } of page.infobox!.groups) {
			if (collapsed === true) expect(title).toBeTruthy();
		}
	});
});

describe("the lists of enemies", () => {
	test("group every enemy by its stratum and its role, in English on every page", () => {
		for (let { categories, slug } of PAGES) expect(categories, slug).toContain(ENEMIES);
		expect(pageOf("golem", "es").categories).toEqual([
			ENEMIES,
			WORDS.en.game.story.strata.forge.name,
			ROLE_CATEGORIES.armored,
		]);
		for (let stratum of STRATA) {
			let { name } = WORDS.en.game.story.strata[stratum];
			let inside = PAGES.filter(({ categories }) => categories.includes(name));
			expect(inside.filter(({ template }) => template === "boss")).toHaveLength(LANGUAGES.length);
		}
	});

	test("leave out the one who waits at the end of the story", () => {
		let hidden = PAGES.filter(({ spoiler }) => spoiler).map(({ slug }) => slug);
		expect(new Set(hidden)).toEqual(new Set(["enemies/forerunner"]));
	});

	test("keep the later phases of the bosses behind a spoiler", () => {
		for (let page of PAGES.filter(({ template }) => template === "boss")) {
			let hidden = page.infobox!.groups.filter(({ spoiler }) => spoiler === true);
			expect(hidden.length, page.slug).toBeGreaterThanOrEqual(2);
			expect(page.body, page.slug).toContain("<spoiler>");
		}
	});
});
