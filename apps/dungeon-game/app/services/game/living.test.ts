/**
 * The economy played with the buttons of the game: the bank and the workshop, moving to another home, the
 * mornings, the bill of a rescue, rest and blessings, outbreaks, and the dummy of the yard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, goHome, growthAt, readyProgress, startGame } from "../../test/game";
import { BEFORE_ITEMS } from "../../test/old-save";

import type { HomeStage, Stirring } from "./economy/state";
import type { GuildmateId } from "./guildmates/cast";
import type { BuildingId, Controls, Progress, WeaponKind } from "./types";

import { YARD } from "./balance";
import { CHURCH_DOOR } from "./church";
import { HOMES, REST_MINUTES } from "./economy/balance";
import { buyHome } from "./economy/home";
import { HOME_STAGES, keep, newEconomy } from "./economy/state";
import { rescueFee } from "./economy/travel";
import { Game, NO_CONTROLS } from "./engine";
import { isWall, TILE } from "./floor";
import { furnishFloor } from "./floors";
import { plainWeapon } from "./gear";
import { whereabouts, whoPrays } from "./guildmates/whereabouts";
import { stageOf } from "./homes";
import { readSave } from "./save";
import { dummySpot } from "./town";
import { sellCrystals } from "./trade";
import { dummyMoment, dummyPush } from "./yard";

/** A playthrough with something changed, and part of its economy. */
function progressWith(
	change: Partial<Progress> = {},
	economy: Partial<Progress["economy"]> = {},
): Progress {
	return { ...readyProgress(), ...change, economy: { ...newEconomy(), ...economy } };
}

/** The kinds of what happened since the last time. */
function heard(game: Game): string[] {
	return game.takeEvents().map(({ kind }) => kind);
}

/** Holds some buttons for some seconds. */
function hold(game: Game, controls: Partial<Controls>, seconds = 1 / 60): void {
	for (let i = 0; i < Math.round(seconds * 60); i++) game.step({ ...NO_CONTROLS, ...controls });
}

/** Presses the button that uses what is near, after letting it go. */
function use(game: Game): void {
	hold(game, {});
	hold(game, { dodge: true });
}

/** Leaves home for the streets. */
function goOut(game: Game): void {
	game.current = 0;
	Object.assign(game.hero, { x: 160, y: 152 });
	use(game);
	expect(game.place).toBe("town");
	game.people = [];
}

/** Goes in through a door of the town. */
function goIn(game: Game, building: BuildingId): void {
	let door = game.room.fixtures.find((one) => one.building === building)!;
	Object.assign(game.hero, { x: door.x, y: door.y + 11 });
	use(game);
}

/** Sleeps in the bed of the home. */
function sleep(game: Game): void {
	let bed = game.room.fixtures.find(({ kind }) => kind === "bed")!;
	Object.assign(game.hero, { x: bed.x, y: bed.y });
	use(game);
}

/** Something stirring on a floor. */
function stirring(change: Partial<Stirring>): Stirring {
	return {
		id: "outbreak-1",
		kind: "outbreak",
		floor: 1,
		species: "skeleton",
		since: 1,
		isKnown: true,
		isPosted: false,
		...change,
	};
}

describe.each(["bank", "workshop"] as const)("the %s", (building) => {
	test("opens on foot, holds the game at its counter, and lets the character out", () => {
		let game = startGame(3);
		goOut(game);
		goIn(game, building);
		expect(game).toMatchObject({ place: "interior", building, keeper: null });

		let counter = game.room.fixtures.find(({ kind }) => kind === "counter")!;
		Object.assign(game.hero, { x: counter.x, y: counter.y + 14 });
		use(game);
		expect(game).toMatchObject({ visiting: building, trading: null, isPaused: true });
		let { x, y } = game.hero;
		hold(game, { move: { x: 0, y: 1 } }, 0.5);
		expect(game.hero).toMatchObject({ x, y });

		game.closeVisit();
		Object.assign(game.hero, { x: 160, y: 152 });
		use(game);
		expect(game.place).toBe("town");
	});
});

test("whoever prays today is in the church instead of the streets, and back there once nobody does", () => {
	let days = Array.from({ length: 60 }, (_, index) => index + 1);
	let day = days.find((one) => whoPrays(3, one).length > 0)!;
	let isStreet = (one: number, id: GuildmateId) =>
		whereabouts({ seed: 3, day: one, reach: 0 }).get(id)?.kind === "street";
	let quiet = days.find((one) => whoPrays(3, day).every((id) => isStreet(one, id)))!;
	let praying: string[] = [...whoPrays(3, day)];
	let namesIn = (game: Game): string[] => game.people.map(({ id }) => id);
	let game = new Game(3, progressWith({ day }));
	Object.assign(game.hero, { x: 160, y: 152 });
	use(game);
	expect(game.place).toBe("town");
	let streets = namesIn(game);
	for (let id of praying) expect(streets).not.toContain(id);

	game.people = [];
	goIn(game, "church");
	expect(namesIn(game)).toEqual(praying);
	Object.assign(game.hero, { x: CHURCH_DOOR.x, y: CHURCH_DOOR.y - 8 });
	use(game);
	expect(game.place).toBe("town");
	expect(namesIn(game)).toEqual(streets);

	game.progress.day = quiet;
	goHome(game);
	expect(game.people).toEqual([]);
	Object.assign(game.hero, { x: 160, y: 152 });
	use(game);
	expect(namesIn(game)).toEqual(expect.arrayContaining(praying));
});

describe("the home", () => {
	test.each(HOME_STAGES)("wakes the character in the %s, where they can walk", (home) => {
		let game = new Game(3, progressWith({}, { home }));
		expect(stageOf(game.room)).toBe(home);
		sleep(game);
		let { x, y } = game.hero;
		hold(game, { move: { x: 1, y: 0 } }, 0.4);
		hold(game, { move: { x: 0, y: 1 } }, 0.4);

		expect(Math.hypot(game.hero.x - x, game.hero.y - y)).toBeGreaterThan(4);
	});

	test("changes in the streets as soon as the character has moved", () => {
		let game = new Game(3, progressWith({ coins: 1_000_000 }));
		goOut(game);
		goIn(game, "bank");
		let bought = buyHome(game.progress);
		if (!isSuccess(bought)) throw bought.error;
		keep(game.progress, bought.data.account);
		Object.assign(game.hero, { x: 160, y: 152 });
		use(game);
		expect(stageOf(game.room)).toBe("cottage");
		goHome(game);

		expect(stageOf(game.room)).toBe("cottage");
	});
});

describe("a morning", () => {
	/** A loan that is due the next day, with its last missed payment still to come. */
	let loan = {
		purpose: { kind: "equipment" as const, item: "borrowed" },
		owed: 300,
		installment: 10,
		next: 2,
		late: 20,
		missed: 2,
	};

	test("collects the payments before the character is told they slept", () => {
		let game = new Game(
			3,
			progressWith({ coins: 100 }, { loans: [{ ...loan, late: 0, missed: 0 }] }),
		);
		sleep(game);
		let events = game.takeEvents();
		let kinds = events.map(({ kind }) => kind);

		expect(game.progress.coins).toBe(90);
		expect(events.find(({ kind }) => kind === "morning")?.morning).toMatchObject({
			kind: "paid",
			coins: 10,
		});
		expect(kinds.indexOf("morning")).toBeLessThan(kinds.indexOf("slept"));
	});

	test.each(["worn", "bag", "chest"] as const)(
		"takes back what was not paid from the %s",
		(where) => {
			let progress = progressWith({}, { loans: [loan] });
			let sword = plainWeapon("borrowed", "steel", "long-sword");
			if (where === "worn") progress.gear.right = sword;
			else progress[where].items.push(sword);
			let game = new Game(3, progress);
			sleep(game);

			expect(JSON.stringify([progress.gear, progress.bag, progress.chest])).not.toContain(
				"borrowed",
			);
			expect(progress.economy.loans).toEqual([]);
		},
	);
});

describe("a rescue", () => {
	test("is paid from the bank, and the rest is owed to the Guild", () => {
		let fee = rescueFee(1);
		let game = new Game(3, progressWith({}, { savings: fee - 5 }));
		goDown(game);
		game.hero.wounds = 2;
		game.strikeHero({ power: 9, direction: { x: 0, y: 1 } });
		expect(game.hero.action.kind).toBe("fallen");
		game.takeEvents();
		game.rescue();
		let rescued = game.takeEvents().find(({ kind }) => kind === "rescued");

		expect(rescued?.bill).toEqual({ coins: fee - 5, owed: 5 });
		expect(game.progress.economy).toMatchObject({ savings: 0, guildDebt: 5, isRested: false });
	});

	test("owed leaves the Guild part of the next crystals", () => {
		let progress = progressWith({ crystals: 10 }, { guildDebt: 1 });
		let sale = sellCrystals(progress);
		if (!isSuccess(sale)) throw sale.error;

		expect(progress.coins).toBe(sale.data);
		expect(progress.economy.guildDebt).toBe(0);
	});
});

describe("a trip", () => {
	test("begins with what the bed gives, which wears off", () => {
		let game = new Game(3, progressWith({}, { home: "mansion" }));
		let plain = { mana: game.magicStats.mana, stamina: game.effects.stamina };
		sleep(game);
		goDown(game);
		let more = 1 + HOMES.mansion.rest;
		expect(game.hero.stamina).toBeCloseTo(plain.stamina * more, 5);
		expect(game.magic.mana).toBeCloseTo(plain.mana * more, 5);
		hold(game, {}, REST_MINUTES * 60 + 1);

		expect(game.hero.stamina).toBeCloseTo(plain.stamina, 5);
		expect(game.magic.mana).toBeCloseTo(plain.mana, 5);
	});

	test("spends its blessing however it ends", () => {
		let game = new Game(3, progressWith({}, { blessing: "edge", home: "house" }));
		let { power } = game.effects;
		goDown(game);
		expect(game.effects.power).toBeCloseTo(power * (1 + HOMES.house.strength), 5);
		game.recall();

		expect(game.progress.economy).toMatchObject({ blessing: null, isRested: false });
		expect(game.effects.power).toBeCloseTo(power, 5);
	});
});

test.each([
	["on a paid trip", (game: Game) => game.travelTo(0)],
	["with a return stone", (game: Game) => game.recall()],
])("poison, fire and cold stay below when the character leaves %s", (_, leave) => {
	let progress = progressWith();
	progress.belt.stones = 1;
	let game = new Game(3, progress);
	goDown(game);
	let healthy = game.effects.speed;
	Object.assign(game.hero, { burning: 2, poisoned: 3, slowed: 2, venom: 5 });
	leave(game);

	expect(game.place).toBe("town");
	expect(game.hero).toMatchObject({ burning: 0, poisoned: 0, slowed: 0, venom: 0 });
	expect(game.effects.speed).toBeCloseTo(healthy, 5);
});

describe("what stirs below", () => {
	test("an outbreak fills the rooms with one species, and ends with its last foe", () => {
		let progress = progressWith({}, { stirrings: [stirring({})] });
		let game = new Game(3, progress);
		goDown(game);
		let foes = game.rooms.flatMap((room) => room.foes);
		expect(new Set(foes.map(({ species }) => species))).toEqual(new Set(["skeleton"]));
		let quiet = furnishFloor(3, progressWith(), 1).flatMap((room) => room.foes);
		expect(foes.length).toBeGreaterThan(quiet.length);

		for (let [index, room] of game.rooms.entries()) {
			game.current = index;
			for (let foe of room.foes) {
				expect(progress.economy.stirrings).toHaveLength(1);
				Object.assign(foe, { life: 0.01, shield: null });
				foe.armor.condition = 0;
				for (let i = 0; i < 20 && room.foes.includes(foe); i++) {
					game.strikeFoe(foe, { power: 50, direction: { x: 0, y: 1 } });
				}
			}
		}
		expect(progress.economy.stirrings).toEqual([]);
		expect(heard(game)).toContain("contained");
	});

	test("leaves the rest of the floor as it would be", () => {
		let still = furnishFloor(3, progressWith(), 4);
		let stirred = furnishFloor(3, progressWith({}, { stirrings: [stirring({ floor: 4 })] }), 4);
		let shapeOf = (rooms: typeof still) => rooms.map((room) => ({ ...room, foes: [] }));

		expect(shapeOf(stirred)).toEqual(shapeOf(still));
	});

	test("a rare foe somebody saw is there, and is gone for good once it falls", () => {
		let rare = stirring({ id: "rare-1", kind: "rare", floor: 2, species: "bat" });
		let progress = progressWith({ growth: growthAt(2) }, { stirrings: [rare] });
		let game = new Game(3, progress);
		game.travelTo(2);
		game.current = game.rooms.findIndex(({ foes }) =>
			foes.some((foe) => foe.rare && foe.species === "bat"),
		);
		expect(game.current).toBeGreaterThan(0);
		let foe = game.room.foes.find((one) => one.rare && one.species === "bat")!;
		foe.life = 0.01;
		foe.armor.condition = 0;
		for (let i = 0; i < 20 && game.room.foes.includes(foe); i++) {
			game.strikeFoe(foe, { power: 50, direction: { x: 0, y: 1 } });
		}

		expect(progress.economy.stirrings).toEqual([]);
	});
});

describe("the yard", () => {
	/** A character in front of the dummy of their yard. */
	function practice(home: HomeStage, weapon: WeaponKind = "long-sword"): Game {
		let progress = progressWith({}, { home });
		progress.gear.right = plainWeapon("own", "iron", weapon);
		progress.gear.left = null;
		progress.magic.slots[0] = { spell: "spark", level: 1, uses: 0 };
		let game = new Game(3, progress);
		goOut(game);
		let dummy = dummySpot(home)!;
		Object.assign(game.hero, { x: dummy.x - TILE - 2, y: dummy.y - 6, facing: "right" });
		expect(isWall(game.room, game.hero.x, game.hero.y)).toBe(false);
		hold(game, {});
		return game;
	}

	test.each(HOME_STAGES.slice(1))("of the %s has a dummy that takes a blow and sways", (home) => {
		let game = practice(home);
		expect(game.weaponsAway).toBe(false);
		let before = structuredClone(game.progress);
		game.takeEvents();
		let moments = new Set<number>();
		for (let i = 0; i < 60; i++) {
			hold(game, { right: i === 0 });
			moments.add(dummyMoment(game));
		}

		expect(heard(game).filter((kind) => kind === "dummy")).toHaveLength(1);
		expect(moments).toEqual(new Set([0, 1, 2]));
		expect(YARD.sways + YARD.returns).toBeLessThan(1);
		expect({ ...game.progress, time: 0 }).toEqual({ ...before, time: 0 });
	});

	test("takes arrows and spells too, which teach nothing", () => {
		let game = practice("house", "bow");
		game.takeEvents();
		hold(game, { right: true }, 0.8);
		hold(game, {}, 0.6);
		expect(heard(game)).toContain("dummy");
		let { mana } = game.magic;
		hold(game, { spells: [true] });
		hold(game, {}, 0.4);

		expect(heard(game)).toContain("dummy");
		expect(game.magic.mana).toBeLessThan(mana);
		expect(game.progress.pending).toEqual(readyProgress().pending);
		expect(game.progress.magic.slots[0]!.uses).toBe(0);
		expect(game.progress.growth.record).toEqual(readyProgress().growth.record);

		goIn(game, "guild");
		expect(game.magic.mana).toBe(mana);
	});

	test.each([
		["a blow", "long-sword", { right: true }],
		["an arrow", "bow", { right: true }],
		["a spell", "long-sword", { spells: [true] }],
	] as const)("pushes the dummy away from %s, from either side", (_, weapon, buttons) => {
		for (let side of [-1, 1]) {
			let game = practice("mansion", weapon);
			let dummy = dummySpot("mansion")!;
			let facing = side === -1 ? ("right" as const) : ("left" as const);
			Object.assign(game.hero, { x: dummy.x + side * (TILE + 2), y: dummy.y - 6, facing });
			expect(isWall(game.room, game.hero.x, game.hero.y)).toBe(false);
			hold(game, {});
			expect(dummyPush(game)).toBeNull();
			hold(game, { ...buttons, spells: "spells" in buttons ? [true] : [] }, 0.8);
			hold(game, {}, 0.6);

			let push = dummyPush(game)!;
			expect(Math.sign(push.x)).toBe(-side);
			expect(Math.abs(push.x)).toBeGreaterThan(Math.abs(push.y));
		}
	});

	test("puts the weapons away in the street", () => {
		let game = practice("cottage");
		let gate = game.room.fixtures.find(({ kind }) => kind === "dungeon")!;
		Object.assign(game.hero, { x: gate.x, y: gate.y + 40 });
		hold(game, { right: true }, 0.2);

		expect(game.weaponsAway).toBe(true);
		expect(game.hero.action.kind).toBe("free");
	});
});

test("a real save from before the economy sleeps, falls and is rescued", async () => {
	let read = await readSave(BEFORE_ITEMS);
	if (!isSuccess(read)) throw read.error;
	let game = new Game(read.data.seed, read.data.progress);
	sleep(game);
	goDown(game);
	game.hero.wounds = 2;
	game.strikeHero({ power: 99, direction: { x: 0, y: 1 } });
	game.rescue();

	expect(game).toMatchObject({ building: "church", floor: 0 });
	expect(game.progress.economy.home).toBe("room");
});
