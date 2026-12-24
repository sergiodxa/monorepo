/**
 * Magic played with the buttons of the game: casting, chants cut short, what spells teach, the mana a
 * night and a camp give back, grimoires from the shop to the spell, and equipment that leaves zones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../test/foes";
import { goDown } from "../../test/game";
import { BEFORE_ITEMS } from "../../test/old-save";

import type { SpellId } from "./magic/spells";
import type { EffectId, FoeSpecies, GodId, Progress } from "./types";

import { GRIMOIRES } from "./balance";
import { Game, newProgress, NO_CONTROLS } from "./engine";
import { DEFAULT_LOOK } from "./look";
import { SPELL_NUMBERS } from "./magic/balance";
import { SPELL_RANKS, SPELLBOOK } from "./magic/spells";
import { buyOffer, stockToday } from "./market";
import { readSave, SAVE_VERSION } from "./save";

/** A fight whose character knows a spell, on the first button. */
function mage(spell: SpellId, foes: ReadonlyArray<FoeSpecies> = ["skeleton"], god?: GodId): Game {
	let game = createFight(foes, { awake: true, god: god ?? null });
	game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
	let foe = firstFoe(game);
	if (foe !== undefined) Object.assign(foe, { x: 160, y: 125 });
	Object.assign(game.hero, { x: 160, y: 165, facing: "up" });
	return game;
}

/** The buttons with the first spell held. */
const CAST = { spells: [true] };

/** The kinds of the spell events since the last time. */
function heard(game: Game): string[] {
	return game.takeSpellEvents().map(({ kind }) => kind);
}

/** The books the shop has on a day of a playthrough. */
function booksOf(change: Partial<Progress>) {
	let progress = { ...newProgress(), ...change };
	return stockToday(3, progress, "shop").flatMap(({ item }) =>
		item.type === "grimoire" ? [item] : [],
	);
}

describe("a spell", () => {
	test("leaves with its button, costs mana, hurts who it reaches and teaches magic", () => {
		let game = mage("fireball");
		let foe = firstFoe(game);
		let before = foe.armor.condition + foe.life;
		run(game, 0.5, { controls: CAST });

		expect(heard(game)).toEqual(expect.arrayContaining(["cast", "impact"]));
		expect(game.magic.mana).toBeLessThan(game.magicStats.mana);
		expect(foe.armor.condition + foe.life).toBeLessThan(before);
		expect(game.progress.pending.magic).toBeGreaterThan(0);
		expect(game.progress.magic.slots[0]!.uses).toBe(1);
		expect(game.progress.growth.record.deeds.magic).toBe(1);
	});

	test("turns the character to where it goes", () => {
		let game = mage("fireball");
		Object.assign(firstFoe(game), { x: 260, y: 165 });
		run(game, 0.1, { controls: { ...CAST, aim: { x: 1, y: 0 } } });

		expect(game.hero.facing).toBe("right");
	});

	test("with a chant is cut short by a roll, and spends nothing", () => {
		let game = mage("meteor", []);
		run(game, 0.2, { controls: CAST });
		expect(game.magic.chant).not.toBeNull();
		run(game, 0.05, { controls: { ...CAST, dodge: true } });

		expect(heard(game)).toEqual(["chanting", "cancelled"]);
		expect(game.magic.mana).toBe(game.magicStats.mana);
	});

	test("with a chant leaves at its end", () => {
		let game = mage("meteor", []);
		run(game, SPELL_NUMBERS.meteor.chant + 0.1, { controls: CAST });

		expect(heard(game)).toContain("cast");
	});

	test("of lightning reaches everyone in the same water", () => {
		let game = mage("spark", ["skeleton", "skeleton"]);
		let below = new Game(3);
		goDown(below);
		game.room.world = {
			...below.room.world!,
			harshness: 1,
			ground: game.room.tiles.map((row) => "~".repeat(row.length)),
		};
		let [near, far] = game.room.foes;
		Object.assign(far!, { x: 185, y: 125 });
		let before = far!.armor.condition;
		run(game, 0.5, { controls: CAST });

		expect(near!.armor.condition).toBeLessThan(1);
		expect(far!.armor.condition).toBeLessThan(before);
	});

	test("stays behind in the room the character leaves", () => {
		let game = new Game(3, newProgress());
		goDown(game);
		game.progress.magic.slots[0] = { spell: "fireball", level: 1, uses: 0 };
		for (let i = 0; i < 6; i++) game.step({ ...NO_CONTROLS, ...CAST });
		expect(game.magic.field.bolts).toHaveLength(1);
		game.recall();

		expect(game.magic.field.bolts).toEqual([]);
	});

	test("that fells a foe counts for Kagutsuchi", () => {
		let game = mage("fireball", ["bat"], "kagutsuchi");
		let foe = firstFoe(game);
		foe.life = 0.01;
		foe.armor.condition = 0;
		run(game, 0.6, { controls: CAST });

		expect(game.room.foes).toEqual([]);
		expect(game.progress.growth.record.feats.kagutsuchi).toBe(1);
	});
});

describe("the mana", () => {
	test("comes back whole with a night's sleep", () => {
		let game = new Game(3);
		game.magic.mana = 0;
		let bed = game.room.fixtures.find(({ kind }) => kind === "bed")!;
		Object.assign(game.hero, { x: bed.x, y: bed.y + 14 });
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });

		expect(game.takeEvents().map(({ kind }) => kind)).toContain("slept");
		expect(game.magic.mana).toBe(game.magicStats.mana);
	});

	test("comes back whole by a camp's fire", () => {
		let game = new Game(3);
		goDown(game);
		game.travelTo(3);
		game.magic.mana = 0;
		let fire = game.room.fixtures.find(({ kind }) => kind === "campfire")!;
		Object.assign(game.hero, { x: fire.x, y: fire.y + 14 });
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });

		expect(game.magic.mana).toBe(game.magicStats.mana);
	});
});

describe("Kagutsuchi", () => {
	test("gives Fireball to a playthrough from before magic, once", () => {
		let progress = { ...newProgress(), god: "kagutsuchi" as const };
		let game = new Game(3, progress);
		expect(progress.magic.slots[0]).toMatchObject({ spell: "fireball", level: 1 });

		game.progress.magic.slots[0] = null;
		expect(new Game(3, progress).progress.magic.slots).toEqual([null, null, null]);
	});
});

describe("grimoires", () => {
	test("are in the shop by the depth reached, the basic ones from the first day", () => {
		let ranks = [0, GRIMOIRES.from.advanced, GRIMOIRES.from.superior].map((deepest) =>
			booksOf({ deepest }).map(({ spell }) => SPELLBOOK[spell].rank),
		);

		expect(ranks).toEqual([["basic"], ["basic", "advanced"], SPELL_RANKS]);
	});

	test("never teach what the character already knows or has a book about", () => {
		let magic = newProgress().magic;
		magic.slots[0] = { spell: "spark", level: 1, uses: 0 };
		let bag = newProgress().bag;
		bag.items.push({ type: "grimoire", id: "old", spell: "shard" });
		let spells = Array.from({ length: 20 }, (_, day) => booksOf({ magic, bag, day })).flat();

		expect(new Set(spells.map(({ spell }) => spell))).toEqual(new Set(["fireball"]));
	});

	test("are bought, kept in the save, read and spent", async () => {
		let progress = { ...newProgress(), coins: 1000 };
		let { item } = stockToday(3, progress, "shop").find((offer) => offer.item.type === "grimoire")!;
		expect(isSuccess(buyOffer(3, progress, "shop", item.id))).toBe(true);
		let stored = JSON.stringify({ version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress });
		let read = await readSave(stored);
		if (!isSuccess(read)) throw read.error;
		let game = new Game(3, read.data.progress);

		expect(game.read(item.id)).toBe(true);
		expect(game.isPaused).toBe(true);
		expect(game.learn()).toBe("learned");
		expect(game.isPaused).toBe(false);
		expect(game.progress.bag.items).toEqual([]);
		expect(game.progress.magic.slots[0]).not.toBeNull();
	});
});

describe("equipment", () => {
	/** Lands a blow with a sword that has some effects. */
	function strikeWith(...effects: EffectId[]): Game {
		let game = createFight(["skeleton"], { awake: true });
		game.progress.gear.right!.properties = effects.map((effect) => ({ effect, amount: 2 }));
		game.magic.mana = 10;
		game.strikeFoe(firstFoe(game), { power: 0.1, direction: { x: 0, y: -1 } });
		return game;
	}

	test("gives mana back with each hit", () => {
		expect(strikeWith("mana").magic.mana).toBe(12);
	});

	test.each([
		[["area"], "fire"],
		[["area", "slow"], "ice"],
		[["area", "stun"], "charge"],
	] as const)("with %j leaves %s on the floor, which trains no magic", (effects, kind) => {
		let game = strikeWith(...effects);
		game.strikeFoe(firstFoe(game), { power: 0.1, direction: { x: 0, y: -1 } });
		expect(game.magic.field.zones.map((zone) => zone.kind)).toEqual([kind]);
		let foe = firstFoe(game);
		let before = foe.armor.condition;
		foe.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
		game.step(NO_CONTROLS);

		expect(foe.armor.condition).toBeLessThan(before);
		expect(game.progress.magic.slots).toEqual([null, null, null]);
		run(game, 2.1);
		expect(game.magic.field.zones).toEqual([]);
	});
});

test("a real save from before magic opens, and can learn", async () => {
	let read = await readSave(BEFORE_ITEMS);
	if (!isSuccess(read)) throw read.error;
	let game = new Game(read.data.seed, read.data.progress);
	game.progress.bag.items.push({ type: "grimoire", id: "book", spell: "spark" });
	game.read("book");

	expect(game.learn()).toBe("learned");
});
