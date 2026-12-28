/**
 * What the assistant says and when, in both languages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { STEPS_PER_SECOND } from "~/app/services/game/types";
import { EN } from "~/resources/locales/en";
import { ES } from "~/resources/locales/es";

import { Assistant, hintOf } from "./assistant";
import { adventurerOf, monsterOf, worldOf } from "./fake-world";
import { languageOf } from "./session";

/** What was said, the newest last. */
function linesOf({ notices }: Assistant): string[] {
	return notices.map(({ text }) => text);
}

describe("hintOf", () => {
	test("teaches what a dungeon needs, in order", () => {
		expect(hintOf(worldOf(["..."]))).toBe("way");
		expect(hintOf(worldOf(["..."], { open: true }))).toBe("bait");
		expect(hintOf(worldOf([".c."], { open: true }))).toBe("defence");
		expect(hintOf(worldOf(["sc."], { open: true }))).toBe("wait");
		expect(hintOf(worldOf([".c."], { open: true, monsters: [monsterOf()] }))).toBe("wait");
	});

	test("asks for the way through a new floor before anything else", () => {
		let world = worldOf(["sc."], { open: true });
		let below = { ...world.floors[0]!, joined: false };
		expect(hintOf({ ...world, floors: [...world.floors, below] })).toBe("join");
	});

	test("keeps quiet while people are inside", () => {
		let tally = { groups: 1, killed: 0, escaped: 0, stolen: 0, drained: 0, lost: 0 };
		let world = worldOf(["sc."], { open: true, tally, adventurers: [adventurerOf()] });
		expect(hintOf(world)).toBeNull();
	});

	test("says when the core cannot hold more", () => {
		expect(hintOf(worldOf(["sc."], { open: true, ether: 500 }))).toBe("full");
	});
});

describe("Assistant", () => {
	test("counts who came in", () => {
		let world = worldOf(["..."]);
		let event = {
			type: "entered",
			group: "g1",
			classes: ["warrior", "cleric", "warrior", "mage"],
			rivals: [],
		} as const;
		let english = new Assistant(world, EN);
		english.hear({ ...event, classes: [...event.classes], rivals: [] });
		expect(linesOf(english)).toEqual(["Four came in: two warriors, a cleric and a mage."]);
		let spanish = new Assistant(world, ES);
		spanish.hear({ ...event, classes: [...event.classes], rivals: [] });
		expect(linesOf(spanish)).toEqual(["Entraron cuatro: dos guerreros, un clérigo y un mago."]);
	});

	test("shows the face of whoever came alone, and a helmet for a group", () => {
		let assistant = new Assistant(worldOf(["..."]), EN);
		assistant.hear({ type: "entered", group: "g1", classes: ["thief"], rivals: [] });
		assistant.hear({ type: "entered", group: "g2", classes: ["thief", "mage"], rivals: [] });
		expect(assistant.notices.map(({ sign }) => sign)).toEqual(["thief", "groups"]);
	});

	test("greets a rival by name, where they stand", () => {
		let rival = adventurerOf({ name: "Ulises", class: "thief", level: 3, escapes: 1, x: 2.5 });
		let assistant = new Assistant(worldOf(["..."], { adventurers: [rival] }), EN);
		assistant.hear({ type: "entered", group: "g1", classes: ["thief"], rivals: ["Ulises"] });
		expect(assistant.notices.at(-1)).toMatchObject({
			text: "Ulises, the thief, is back, now level 3.",
			at: { x: 2.5, y: 0.5 },
			tone: "warning",
		});
	});

	test("tells how a visit ended", () => {
		let assistant = new Assistant(worldOf(["..."]), EN);
		let end = { type: "ended", group: "g1" } as const;
		assistant.hear({ ...end, escaped: 2, killed: 1, gold: 30, drained: 12 });
		assistant.hear({ ...end, escaped: 0, killed: 3, gold: 0, drained: 0 });
		expect(linesOf(assistant)).toEqual([
			"Two got out and one died. They took 30 gold and 12 éter.",
			"None of them got out.",
		]);
	});

	test("tells once that a group drains the core", () => {
		let world = worldOf(["..."], { adventurers: [adventurerOf()] });
		let assistant = new Assistant(world, EN);
		let sip = { type: "drained", by: "a1", ether: 2, at: { x: 0, y: 0 } } as const;
		assistant.hear(sip);
		assistant.hear(sip);
		expect(linesOf(assistant)).toEqual(["Mirta reached the core and is draining it."]);
	});

	test("tells the gold of a chest from the gold on the floor, once each", () => {
		let world = worldOf(["..."], { adventurers: [adventurerOf()] });
		let take = { type: "stole", by: "a1", gold: 11, at: { x: 0, y: 0 } } as const;
		let linesIn = (words: typeof EN) => {
			let assistant = new Assistant(world, words);
			for (let from of ["floor", "chest", "floor"] as const) assistant.hear({ ...take, from });
			return linesOf(assistant);
		};
		expect(linesIn(EN)).toEqual([
			"Mirta picked up 11 gold that was lying on the floor.",
			"Mirta took 11 gold from a chest.",
		]);
		expect(linesIn(ES)).toEqual([
			"Mirta juntó 11 de oro que había en el piso.",
			"Mirta sacó 11 de oro de un cofre.",
		]);
	});

	test("tells once that a group went down, and says nothing when it comes back up", () => {
		let world = worldOf(["..."], { adventurers: [adventurerOf()] });
		let assistant = new Assistant(world, EN);
		assistant.hear({ type: "climbed", figure: "a1", from: 0, to: 1 });
		assistant.hear({ type: "climbed", figure: "a1", from: 0, to: 1 });
		assistant.hear({ type: "climbed", figure: "a1", from: 1, to: 0 });
		expect(linesOf(assistant)).toEqual(["They came down the stairs."]);
	});

	test("tells only of the first goblin a nest raises", () => {
		let assistant = new Assistant(worldOf(["..."]), EN);
		for (let monster of ["m1", "m2"]) {
			assistant.hear({ type: "born", monster, at: { x: 0.5, y: 0.5 } });
		}
		expect(linesOf(assistant)).toEqual([EN.notices.born]);
		let resumed = new Assistant(assistant.world, EN, assistant.told);
		resumed.hear({ type: "born", monster: "m3", at: { x: 0.5, y: 0.5 } });
		expect(resumed.notices).toEqual([]);
	});

	test("says few things at once, and keeps the warnings", () => {
		let assistant = new Assistant(worldOf(["..."]), EN);
		assistant.hear({ type: "emptied" });
		for (let _ of [1, 2, 3, 4]) assistant.hear({ type: "opened" });
		expect(assistant.notices).toHaveLength(3);
		expect(assistant.notices[0]?.text).toBe(EN.notices.emptied);
	});

	test("forgets by the time of the game, so a pause keeps what was said", () => {
		let world = worldOf(["..."]);
		let assistant = new Assistant(world, EN);
		assistant.hear({ type: "opened" });
		assistant.tidy();
		expect(assistant.notices).toHaveLength(1);
		Object.assign(world, { step: 15 * STEPS_PER_SECOND });
		assistant.tidy();
		expect(assistant.notices).toHaveLength(1);
		Object.assign(world, { step: 16 * STEPS_PER_SECOND });
		assistant.tidy();
		expect(assistant.notices).toEqual([]);
	});
});

describe("languageOf", () => {
	test("takes the first language the game speaks", () => {
		expect(languageOf(["pt-BR", "es-AR", "en"])).toBe("es");
		expect(languageOf(["fr"])).toBe("en");
	});
});
