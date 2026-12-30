/**
 * What the bestiary tells: which kinds show and under which place, what each page says as more is known,
 * and who is among the ones with a name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { KindredId } from "~/app/services/game/bestiary/families";
import type { FoeSpecies, Progress } from "~/app/services/game/types";

import { BESTIARY } from "~/app/services/game/bestiary/balance";
import { KINDRED, kindredOf, kindredWith } from "~/app/services/game/bestiary/families";
import { askFor, meetSpecies, noteFallen } from "~/app/services/game/bestiary/state";
import { ELEMENTALS_SPECIES } from "~/app/services/game/styles/elementals/species";
import { monsterOf } from "~/app/services/game/styles/monsters";
import { SLIMES_SPECIES } from "~/app/services/game/styles/slimes/species";
import { SPECIES } from "~/app/services/game/types";
import { veteranOf } from "~/app/services/game/veterans/veterans";
import { findOut } from "~/app/services/game/weaknesses";
import { readyProgress } from "~/app/test/game";

import {
	bestiaryCount,
	bestiaryGroups,
	floorsText,
	kindPage,
	namedEntries,
	whereText,
} from "./bestiary-words";
import { LANGUAGES, translatorFor } from "./language";

/** The dungeon every page of these tests is about. */
const SEED = 7;

/** A playthrough that reached a floor. */
function reached(deepest: number): Progress {
	return Object.assign(readyProgress(), { deepest });
}

/** Has a kind met on some floors, with some of them beaten. */
function study(progress: Progress, species: FoeSpecies, floors: number[], beaten: number): void {
	for (let floor of floors) meetSpecies(progress.bestiary, species, floor);
	meetSpecies(progress.bestiary, species, floors[0]!).beaten = beaten;
}

describe.each(LANGUAGES)("the list in %s", (language) => {
	let t = translatorFor(language);

	test("has every kind once, and says nothing of the end of the story until it is met", () => {
		let progress = reached(3);
		let listed = () =>
			bestiaryGroups(t, SEED, progress).flatMap(({ entries }) =>
				entries.map(({ species }) => species),
			);
		expect(listed().sort()).toEqual(SPECIES.filter((one) => one !== "forerunner").sort());
		expect(bestiaryCount(progress)).toEqual({ count: 0, all: SPECIES.length - 1 });
		meetSpecies(progress.bestiary, "forerunner", null);
		expect(listed()).toContain("forerunner");
		expect(bestiaryCount(progress)).toEqual({ count: 1, all: SPECIES.length });
	});

	test("keeps each family together, under names that always show", () => {
		let groups = bestiaryGroups(t, SEED, reached(0));
		let inside = (id: string) => groups.find((group) => group.id === id)!;
		let colors = ["red", "blue", "white", "black", "green"];
		expect(inside("dragons").entries.map(({ species }) => species)).toEqual([
			...colors.map((color) => `${color}-whelp`),
			...colors.map((color) => `${color}-dragon`),
			"typhon",
			"leviathan",
			"lindorm",
			"nidhogg",
			"ladon",
			"fafnir",
			...colors.map((color) => `tiamat-${color}`),
		]);
		let wild = ["fire", "earth", "air", "water", "ice", "thunder", "shadow", "light"];
		expect(inside("elementals").entries.map(({ species }) => species)).toEqual([
			...wild.map((element) => `wild-${element}`),
			"ifrit",
			"gnome",
			"sylph",
			"undine",
			"jokul",
			"raiju",
			"erebus",
			"lucero",
		]);
		expect(ELEMENTALS_SPECIES).toHaveLength(wild.length);
		let slimes = inside("slimes").entries.map(({ species }) => species);
		expect(slimes.slice(0, 6)).toEqual([
			"slime",
			"yellow-slime",
			"brown-slime",
			"gray-slime",
			"crystal-slime",
			"sand-slime",
		]);
		expect(slimes.slice(-4)).toEqual([
			"black-slime",
			"shifting-slime",
			"golden-slime",
			"slime-king",
		]);
		expect([...slimes].sort()).toEqual([...SLIMES_SPECIES, "slime-king"].sort());
		for (let id of KINDRED) {
			expect(inside(id).name).not.toBe("???");
			expect(inside(id).entries.every(({ known }) => known === "unknown")).toBe(true);
		}
		let others = groups.flatMap(({ entries, id }) =>
			KINDRED.some((one) => one === id) ? [] : entries.map(({ species }) => species),
		);
		expect(others).toEqual(expect.arrayContaining(["wyvern", "hydra", "common-hydra", "gel-cube"]));
		let named = /slime|skeleton|ghost|golem|goblin|^orc/;
		expect(others.filter((species) => named.test(species))).toEqual([]);
	});

	test("lists everyone once, in one family at most", () => {
		let all = bestiaryGroups(t, SEED, reached(0)).flatMap(({ entries }) => entries);
		let related = KINDRED.flatMap(kindredOf);
		expect(new Set(related).size).toBe(related.length);
		expect(all.map(({ species }) => species).sort()).toEqual(
			SPECIES.filter((species) => species !== "forerunner").sort(),
		);
	});

	test("puts everyone who got up after dying with the undead or the ghosts", () => {
		let risen = SPECIES.filter((species) => monsterOf(species)?.isUndead === true);
		expect(risen.length).toBeGreaterThan(0);
		for (let species of risen) expect(["undead", "ghosts"]).toContain(kindredWith(species));
	});

	test("ends the families that have a king with them", () => {
		let last = (id: KindredId) => kindredOf(id).at(-1);
		expect(kindredOf("undead").slice(-2)).toEqual(["lich", "wight-king"]);
		expect([last("slimes"), last("goblins"), last("orcs")]).toEqual([
			"slime-king",
			"goblin-king",
			"orc-king",
		]);
	});

	test("names a place once the character is about to reach it", () => {
		let hidden = (deepest: number) =>
			bestiaryGroups(t, SEED, reached(deepest)).filter(({ name }) => name === "???").length;
		expect([0, 1, 16, 75].map(hidden)).toEqual([5, 3, 2, 0]);
	});
});

test("the list tells the kinds with known weak points, at every depth they fell at or only at some", () => {
	let progress = reached(40);
	let knownIn = () =>
		bestiaryGroups(translatorFor("en"), SEED, progress)
			.flatMap(({ entries }) => entries)
			.find(({ species }) => species === "wolf")?.spots;
	let { falls } = BESTIARY.spots;
	let page = meetSpecies(progress.bestiary, "wolf", 3);
	expect(knownIn()).toBe("none");
	page.depths = [{ from: 1, falls }];
	expect(knownIn()).toBe("all");
	page.depths = [
		{ from: 1, falls },
		{ from: 16, falls: 1 },
	];
	expect(knownIn()).toBe("some");
});

describe("the page of a kind", () => {
	let t = translatorFor("en");

	test("hides the name of one nobody met", () => {
		let page = kindPage(t, SEED, reached(5), "wolf");
		expect(page).toMatchObject({ known: "unknown", name: "???", beaten: null, nature: [] });
		expect(JSON.stringify(page.about)).not.toMatch(/wolf/i);
	});

	test("shows one asked for with its name, and says that nothing else is known", () => {
		let progress = reached(5);
		askFor(progress.bestiary, "skeleton");
		let page = kindPage(t, SEED, progress, "skeleton");
		expect(page).toMatchObject({ known: "told", name: "Skeleton", beaten: null, nature: [] });
		expect(page.about.at(-1)).toBe("Nothing else is known.");
		expect(JSON.stringify(page)).not.toMatch(/floor/);
		expect(bestiaryCount(progress).count).toBe(0);
	});

	test("tells whose word something is, and a rumor apart from it, before and after it is found wrong", () => {
		let progress = reached(5);
		let told = { species: "skeleton", day: 1 } as const;
		let mistake = {
			...told,
			by: "neighbor-1",
			claim: { kind: "resists", damage: "fire" },
			standing: "rumor",
		} as const;
		progress.bestiary.told = [
			{
				...told,
				by: "adventurer-2",
				claim: { kind: "weak", damage: "blunt" },
				standing: "known",
			},
			{ ...told, by: "adventurer-2", claim: { kind: "floor", floor: 4 }, standing: "known" },
			mistake,
		];
		let page = kindPage(t, SEED, progress, "skeleton");
		expect(page).toMatchObject({ known: "told", name: "Skeleton" });
		expect(page.about.at(-1)).toBe("Ingrid says it is on floor 4.");
		expect(page.nature).toMatchObject([{ text: "Weak to blunt", note: "says Ingrid" }]);
		expect(page.rumors).toEqual([{ text: "Rumor from Tomé: resists fire", wrong: null }]);

		progress.bestiary.told[2] = { ...mistake, standing: "wrong" };
		study(progress, "skeleton", [4], 5);
		page = kindPage(t, SEED, progress, "skeleton");
		expect(page.about).toEqual(["Seen on floor 4.", "Never sleeps."]);
		expect(page.nature).toMatchObject([{ text: "Weak to blunt", note: null }]);
		expect(page.rumors).toEqual([{ text: "Tomé was wrong:", wrong: "resists fire" }]);
	});

	test("says that a wanderer has no floor of its own", () => {
		expect(whereText(t, SEED, reached(40), "bellringer")).toBe("It has no floor of its own.");
		expect(whereText(t, SEED, reached(1), "wolf")).toMatch(/^Not on any floor/);
	});

	test("fills in with the ones that fall", () => {
		let progress = reached(5);
		study(progress, "skeleton", [1, 2, 3], 4);
		let page = kindPage(t, SEED, progress, "skeleton");
		expect(page.about).toEqual(["Seen on floors 1 to 3.", "Never sleeps."]);
		expect(page.beaten).toBe("Beaten: 4");
		expect(page.nature).toEqual([]);
		expect(page.left).toBe("Beat 1 more to learn something else.");
		study(progress, "skeleton", [1], 5);
		page = kindPage(t, SEED, progress, "skeleton");
		expect(page.nature).toMatchObject([{ verdict: "weak", text: "Weak to blunt" }]);
	});

	test("a boss has its title first", () => {
		let progress = reached(20);
		study(progress, "minotaur", [15], 1);
		let page = kindPage(t, SEED, progress, "minotaur");
		expect(page.name).toBe("Asterion");
		expect(page.about[0]).toBe("The Minotaur of the Labyrinth.");
	});

	test("tells how it lives once one falls, naming only the food already met", () => {
		let progress = reached(5);
		study(progress, "wolf", [2], 0);
		expect(kindPage(t, SEED, progress, "wolf").about.join(" ")).not.toContain("asleep");
		study(progress, "wolf", [2], 1);
		let alone = kindPage(t, SEED, progress, "wolf").about.join(" ");
		expect(alone).toContain("Sometimes asleep.");
		expect(alone).not.toContain("Hunts");
		study(progress, "goblin", [2], 0);
		expect(kindPage(t, SEED, progress, "wolf").about.join(" ")).toContain("Hunts goblins.");
	});

	test("tells what a hit already showed", () => {
		let progress = reached(5);
		study(progress, "skeleton", [1], 0);
		findOut(progress.findings, "skeleton", "blunt");
		expect(kindPage(t, SEED, progress, "skeleton").nature).toHaveLength(1);
	});

	test("says from where a resistance shows, and that champions have it before", () => {
		let progress = reached(60);
		study(progress, "skeleton", [3], 20);
		let notes = () => kindPage(t, SEED, progress, "skeleton").nature.map(({ note }) => note);
		expect(notes()).toEqual([null, "only champions"]);
		study(progress, "skeleton", [50], 20);
		expect(notes()).toEqual([null, "from floor 16", "from floor 46"]);
		expect(kindPage(t, SEED, progress, "skeleton").left).toBe("You know all there is to know.");
	});
});

test("floors in a row are joined, and the rest told one by one", () => {
	let spans = [
		{ from: 1, to: 1 },
		{ from: 4, to: 5 },
		{ from: 8, to: 12 },
	];
	expect(floorsText(translatorFor("en"), spans)).toBe("floors 1, 4, 5 and 8 to 12");
	expect(floorsText(translatorFor("es"), spans.slice(0, 1))).toBe("el piso 1");
	expect(floorsText(translatorFor("es"), [])).toBe("");
});

describe("the ones with a name", () => {
	let t = translatorFor("en");

	test("tell how many times they won and when they fell, the latest first", () => {
		let { bestiary, ...rest } = reached(9);
		noteFallen(bestiary, {
			kind: "rival",
			name: "Grash",
			title: { id: "second.twice" },
			species: "goblin",
			floor: 4,
			wins: 2,
			day: 6,
		});
		noteFallen(bestiary, {
			kind: "wanderer",
			name: null,
			species: "bellringer",
			floor: 8,
			wins: 0,
			day: null,
		});
		let { fallen, waiting } = namedEntries(t, { bestiary, ...rest }, 5);
		expect(waiting).toEqual([]);
		expect(fallen.map(({ about, name, story }) => [name, about, story])).toEqual([
			["Bellringer", "Floor 8", "Never beat you."],
			["Grash", "Goblin, floor 4", "Fell on day 6. Beat you 2 times."],
		]);
		expect(fallen.map(({ title }) => title)).toEqual([
			null,
			translatorFor("en")("rivals.titles.second.twice").replace(/^./, (first) =>
				first.toUpperCase(),
			),
		]);
	});
});

test("a veteran waits among the ones with a name once it was seen, until it is gone", () => {
	let t = translatorFor("en");
	let floor = Array.from({ length: 60 }, (_, index) => index + 10).find(
		(one) => veteranOf(5, readyProgress(), one) !== null,
	)!;
	let { name } = veteranOf(5, readyProgress(), floor)!;
	let namesWith = (veterans: Progress["veterans"]) =>
		namedEntries(t, { ...readyProgress(), veterans }, 5).waiting.map((one) => one.name);
	expect(namesWith({ seen: [], gone: [] })).toEqual([]);
	expect(namesWith({ seen: [floor], gone: [] })).toEqual([name]);
	expect(namesWith({ seen: [floor], gone: [floor] })).toEqual([]);
});
