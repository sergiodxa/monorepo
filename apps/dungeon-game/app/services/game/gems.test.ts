/**
 * The gems played through the engine: who leaves them, the bag that carries and loses them, what each step
 * does to a piece, and that an offer never changes however often a save is loaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { growthAt, readyProgress, startGame } from "../../test/game";

import type { Durable, Equipment, Foe, Item, Progress, Rarity } from "./types";

import { FIXED_STEP, GEMS, RARITY, WOUNDS } from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { createFoe, endOf } from "./floor";
import { createFoe as createSpecies } from "./foes/create";
import { plainArmor, plainWeapon } from "./gear";
import { gemsIn, improvementOf } from "./gems";
import { createGems, isEquipment, listPrice } from "./items";
import { DEFAULT_LOOK } from "./look";
import { trades } from "./market";
import { isWanted, pricesOf } from "./prices";
import { readSave, SAVE_VERSION } from "./save";

/** A game on a floor of the dungeon. */
function goTo(floor: number, change: Partial<Progress> = {}, seed = 3): Game {
	let game = startGame(seed, { ...readyProgress(), growth: growthAt(9), ...change });
	game.travelTo(floor);
	return game;
}

/** A game at home whose bag holds a blade and some gems. */
function atHome(
	gems: number,
	piece: Partial<Pick<Equipment, "level" | "rarity">> = {},
	change: Partial<Progress> = {},
): Game {
	let game = startGame(3, { ...readyProgress(), ...change });
	let blade = { ...plainWeapon("blade", "iron", "long-sword"), ...piece };
	game.progress.bag.items = [blade, ...(gems > 0 ? [createGems(gems)] : [])];
	return game;
}

/** The blade of the bag. */
function blade(game: Game): Equipment {
	return game.progress.bag.items.find((item) => item.id === "blade") as Equipment;
}

/** What gems would do to the blade. */
function offer(game: Game) {
	return improvementOf(game.seed, game.progress, blade(game))!;
}

/** Improves the blade with the first property offered. */
function improve(game: Game) {
	return game.improve("blade", offer(game)?.choices[0]?.effect ?? null);
}

/** Runs the game for some seconds with the buttons untouched. */
function wait(game: Game, seconds: number): void {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step(NO_CONTROLS);
}

/** Brings a foe down with one blow. */
function finish(game: Game, foe: Foe): void {
	Object.assign(foe, { life: 0.01, shield: null, action: { kind: "hunt", time: 0 } });
	foe.armor.protection = 0;
	game.strikeFoe(foe, { power: 1000, direction: { x: 1, y: 0 } });
}

/** The gems lying in the room. */
function lying(game: Game): number {
	let items = game.room.fixtures.flatMap(({ item }) => (item === undefined ? [] : [item]));
	return items.reduce((sum, item) => (item.type === "gem" ? sum + item.count : sum), 0);
}

describe("a gem is found", () => {
	test.each([
		["the first time a boss falls", [], GEMS.from.firstBoss],
		["when it falls again", [{ floor: 14, day: 1 }], GEMS.from.boss],
	])("%s", (_, bosses, count) => {
		let game = goTo(14, { day: 30 });
		game.progress.world.bosses = bosses;
		game.current = endOf(game.rooms);
		let boss = createSpecies(1, "minotaur", { x: 200, y: 120 });
		game.room.foes = [boss];
		Object.assign(game.hero, { x: 60, y: 160 });
		finish(game, boss);
		expect(lying(game)).toBe(count);
	});

	test("under a champion, and picked up by walking over it", () => {
		let game = goTo(9);
		game.current = endOf(game.rooms);
		game.room.world!.kind = "champion";
		let champion = createFoe(1, "skeleton", { x: 200, y: 120 });
		game.room.foes = [champion];
		Object.assign(game.hero, { x: 60, y: 160 });
		finish(game, champion);
		expect(lying(game)).toBe(GEMS.from.champion);

		let gem = game.room.fixtures.find(({ item }) => item?.type === "gem")!;
		Object.assign(game.hero, { x: gem.x, y: gem.y });
		wait(game, 0.1);
		expect(gemsIn(game.progress)).toBe(GEMS.from.champion);
	});

	test("in a few chests, and always in the same ones", () => {
		let open = (seed: number, opens: number) => {
			let game = goTo(3, {}, seed);
			game.progress.made = opens;
			game.room.foes = [];
			game.room.fixtures = [{ kind: "chest", x: 160, y: 118 }];
			Object.assign(game.hero, { x: 160, y: 130, facing: "up" });
			game.step(NO_CONTROLS);
			game.step({ ...NO_CONTROLS, dodge: true });
			wait(game, 0.1);
			return lying(game) + gemsIn(game.progress);
		};
		let all = Array.from({ length: 250 }, (_, made) => open(3, made));
		let share = all.reduce((sum, count) => sum + count, 0) / all.length;
		expect(share).toBeGreaterThan(GEMS.from.chest / 2);
		expect(share).toBeLessThan(GEMS.from.chest * 2);
		let lucky = all.indexOf(1);
		expect(open(3, lucky)).toBe(1);
	});

	test("never under a common foe", () => {
		for (let seed = 0; seed < 60; seed++) {
			let game = goTo(9, {}, seed);
			game.room.world!.kind = "plain" as never;
			game.room.foes = [createFoe(seed, "skeleton", { x: 200, y: 120 })];
			finish(game, game.room.foes[0]!);
			expect(lying(game)).toBe(0);
		}
	});
});

describe("the bag", () => {
	test("keeps every gem in one place, and a fall loses them with the rest", () => {
		let game = goTo(3);
		game.progress.bag.items = [createGems(2)];
		game.room.foes = [];
		game.room.fixtures = [
			{ kind: "loot", x: 160, y: 130, item: createGems(3) },
			{ kind: "loot", x: 160, y: 130, item: createGems() },
		];
		Object.assign(game.hero, { x: 160, y: 130 });
		wait(game, 0.1);
		expect(game.progress.bag.items).toEqual([createGems(6)]);

		for (let i = 0; i < WOUNDS; i++) {
			game.hero.safe = 0;
			game.strikeHero({ power: 99, direction: { x: 0, y: 1 } });
		}
		expect(gemsIn(game.progress)).toBe(0);
		expect(game.progress.bags[0]!.items).toEqual([createGems(6)]);
	});

	test("takes one more when it is full, if it already has some", () => {
		let game = goTo(3);
		let caps = Array.from({ length: 11 }, (_, index) => plainArmor(`cap-${index}`, "iron", "head"));
		game.progress.bag.items = [...caps, createGems()];
		game.room.foes = [];
		game.room.fixtures = [{ kind: "loot", x: 160, y: 130, item: createGems() }];
		Object.assign(game.hero, { x: 160, y: 130 });
		wait(game, 0.1);
		expect(gemsIn(game.progress)).toBe(2);
	});

	test("nobody buys them", () => {
		expect(isWanted(createGems())).toBe(false);
		for (let place of ["smith", "shop"] as const) {
			expect(trades(place, createGems())).toBe(false);
		}
	});
});

describe("improving a piece", () => {
	test("goes from common to epic for one, two and four gems, and no further", () => {
		let game = atHome(20, {}, { deepest: 9 });
		let has = 20;
		for (let rarity of ["uncommon", "rare", "epic"] as const) {
			let step = offer(game);
			expect(step).toMatchObject({ rarity, cost: GEMS.cost[rarity], level: 9 });
			expect(step.choices).toHaveLength(2);
			expect(isSuccess(improve(game))).toBe(true);
			has -= GEMS.cost[rarity];
			expect(gemsIn(game.progress)).toBe(has);
			expect(blade(game)).toMatchObject({ rarity, level: 9 });
			let { properties } = blade(game);
			expect(properties.length).toBeGreaterThanOrEqual(RARITY[rarity].properties.from);
			expect(new Set(properties.map(({ effect }) => effect)).size).toBe(properties.length);
			expect(properties).toEqual(expect.arrayContaining([step.choices[0], ...step.sure]));
			expect(properties).not.toContainEqual(step.choices[1]);
		}
		expect(offer(game)).toBeNull();
	});

	test("takes the property the player picked, and only one of the two offered", () => {
		let game = atHome(3);
		let [, second] = offer(game).choices;
		let odd = game.improve("blade", "bounce");
		expect(isFailure(odd) && odd.error.reason).toBe("choice");
		let none = game.improve("blade", null);
		expect(isFailure(none) && none.error.reason).toBe("choice");
		expect(gemsIn(game.progress)).toBe(3);

		game.improve("blade", second!.effect);
		expect(blade(game).properties).toEqual([second]);
	});

	test.each<Rarity>(["epic", "legendary", "mythic"])(
		"only brings a piece that is %s to the deepest floor, for one gem",
		(rarity) => {
			let game = atHome(2, { rarity, level: 4 }, { deepest: 12 });
			expect(offer(game)).toMatchObject({ rarity, cost: 1, level: 12, choices: [], sure: [] });
			let before = listPrice(blade(game));
			improve(game);
			expect(blade(game)).toMatchObject({ rarity, level: 12, properties: [] });
			expect(listPrice(blade(game))).toBeGreaterThan(before);

			let again = game.improve("blade", null);
			expect(isFailure(again) && again.error.reason).toBe("current");
			expect(gemsIn(game.progress)).toBe(1);
		},
	);

	test("makes what a piece already did as strong as its new floor", () => {
		let game = atHome(1, {}, { deepest: 1 });
		improve(game);
		let [weak] = blade(game).properties;
		game.progress.deepest = 30;
		game.progress.bag.items.push(createGems(2));
		improve(game);
		let grown = blade(game).properties.find(({ effect }) => effect === weak!.effect)!;
		expect(grown.amount).toBeGreaterThan(weak!.amount);
	});

	test("never takes a piece back to a floor above the one it is from", () => {
		let game = atHome(1, { level: 20 }, { deepest: 6 });
		improve(game);
		expect(blade(game).level).toBe(20);
	});

	test("works on what the character wears, and not on what is in the chest at home", () => {
		let game = atHome(4);
		let [piece] = game.progress.bag.items;
		game.progress.bag.items = [createGems(4)];
		game.progress.chest.items = [piece!];
		let stored = game.improve("blade", null);
		expect(isFailure(stored) && stored.error.reason).toBe("missing");

		let { body } = game.progress.gear;
		let step = improvementOf(game.seed, game.progress, body!)!;
		expect(isSuccess(game.improve(body!.id, step.choices[0]!.effect))).toBe(true);
		expect(game.progress.gear.body!.rarity).toBe("uncommon");
	});

	test("waits for no foe to be awake, and for enough gems", () => {
		let game = goTo(3);
		game.progress.bag.items = [plainWeapon("blade", "iron", "long-sword"), createGems()];
		let foe = createFoe(1, "skeleton", { x: 200, y: 120 });
		foe.action = { kind: "hunt", time: 0 };
		game.room.foes = [foe];
		let near = improve(game);
		expect(isFailure(near) && near.error.reason).toBe("danger");
		game.room.foes = [];
		expect(isSuccess(improve(game))).toBe(true);

		let poor = improve(game);
		expect(isFailure(poor) && poor.error.reason).toBe("gems");
	});

	test("offers the same after a save is loaded", async () => {
		let game = atHome(3);
		let first = offer(game);
		let { progress, seed } = game;
		let stored = JSON.stringify({
			version: SAVE_VERSION,
			trip: null,
			seed,
			look: DEFAULT_LOOK,
			progress,
		});
		let read = await readSave(stored);
		if (!isSuccess(read)) throw read.error;
		expect(offer(new Game(read.data.seed, read.data.progress))).toEqual(first);
	});
});

describe("the price of an improved piece", () => {
	test("is still the one from before its first gem for whoever buys it", () => {
		let game = atHome(20, {}, { deepest: 20 });
		let before = pricesOf(game.progress, blade(game));
		for (let i = 0; i < 3; i++) improve(game);
		let after = pricesOf(game.progress, blade(game));
		expect(blade(game).before).toEqual({ rarity: "common", level: 1 });
		expect([after.sell, after.bank]).toEqual([before.sell, before.bank]);
		expect(after.buy).toBeGreaterThan(before.buy);
	});

	test("follows its wear like any other", () => {
		let game = atHome(1);
		improve(game);
		let piece = blade(game) as Durable;
		let whole = pricesOf(game.progress, piece).sell;
		piece.condition = 0.3;
		expect(pricesOf(game.progress, piece).sell).toBeLessThan(whole);
	});
});

describe("the smith", () => {
	/** Stands at the counter of the smith and uses it. */
	function call(items: Item[]): Game {
		let game = startGame(3);
		game.progress.bag.items = items;
		enter(game);
		return game;
	}

	/** Goes to the counter of the smith and presses the button that uses it. */
	function enter(game: Game): void {
		game.building = "smith";
		let counter = { kind: "counter", building: "smith", x: 160, y: 100 } as const;
		game.room.fixtures = [counter];
		game.people = [];
		Object.assign(game.hero, { x: 160, y: 112, facing: "up" });
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });
	}

	test("explains the first gem once, before trading", () => {
		let game = call([createGems()]);
		expect(game).toMatchObject({ isTaught: true, trading: null, isPaused: true });
		game.closeTeaching();
		expect(game).toMatchObject({ isTaught: false, trading: "smith" });
		game.closeTrade();
		wait(game, 0.1);
		enter(game);
		expect(game).toMatchObject({ isTaught: false, trading: "smith" });
	});

	test("says nothing of them to whoever brings none", () => {
		let game = call([plainArmor("cap", "iron", "head")]);
		expect(game).toMatchObject({ isTaught: false, trading: "smith" });
		expect(game.progress.knowsGems).toBe(false);
	});
});

test("only equipment can be improved", () => {
	let progress = readyProgress();
	expect(improvementOf(3, progress, createGems())).toBeNull();
	expect(isEquipment(createGems())).toBe(false);
});
