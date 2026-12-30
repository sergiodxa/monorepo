/**
 * What falls on the floor, played through the engine: small loot under the character's feet, what waits for
 * the button, where it lands, wearing it at once and the great finds left behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { growthAt, readyProgress } from "../../test/game";

import type { Controls, Equipment, Fixture, GameEvent, Item, Progress, Vector } from "./types";

import { BAGS, FINDS, FIXED_STEP } from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { greatIn, isGreat, landingFor } from "./finds";
import { createFoe, isSolid, sizeOf, TILE } from "./floor";
import { plainArmor, plainShield, plainWeapon } from "./gear";
import { createGems } from "./items";
import { DEFAULT_LOOK } from "./look";
import { leaveItem } from "./pack";
import { readSave, SAVE_VERSION } from "./save";

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, seconds: number, controls: Partial<Controls> = {}): GameEvent[] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents();
}

/** Presses a button once, and answers what happened. */
function press(game: Game, button: "dodge" | "swap", held: Partial<Controls> = {}): GameEvent[] {
	game.step({ ...NO_CONTROLS, ...held });
	game.step({ ...NO_CONTROLS, ...held, [button]: true });
	return game.takeEvents();
}

/** How many times something happened. */
function count(events: ReadonlyArray<GameEvent>, kind: GameEvent["kind"]): number {
	return events.filter((event) => event.kind === kind).length;
}

/** A character in the middle of an empty room of a floor. */
function below(change: Partial<Progress> = {}, floor = 1): Game {
	let game = new Game(3, { ...readyProgress(), growth: growthAt(9), ...change });
	game.travelTo(floor);
	game.room.foes = [];
	Object.assign(game.hero, { x: 160, y: 130 });
	hold(game, 0.1);
	return game;
}

/** Leaves an item on the floor. */
function lay(game: Game, item: Item, at: Vector): Fixture {
	let loot: Fixture = { kind: "loot", ...at, item };
	game.room.fixtures.push(loot);
	return loot;
}

/** The items on the floor of the room. */
function loot(game: Game): string[] {
	return game.room.fixtures.flatMap(({ item, kind }) => (kind === "loot" && item ? item.id : []));
}

/** What the bag holds. */
function bag(game: Game): string[] {
	return game.progress.bag.items.map(({ id }) => id);
}

/** A bag with no room for another piece. */
function fullBag(): Progress["bag"] {
	let items = Array.from({ length: BAGS.basic.slots }, (_, index) =>
		plainShield(`old-${index}`, "wood"),
	);
	return { size: "basic", items };
}

/** A piece of a rank. */
function ranked<T extends Equipment>(item: T, rarity: Equipment["rarity"]): T {
	return { ...item, rarity };
}

describe("small loot", () => {
	test("without the glow it waits until the character walks over it", () => {
		let game = below();
		game.room.crystals.push({ x: 200, y: 130, size: 0, time: 1 });
		lay(game, createGems(2), { x: 200, y: 130 });
		hold(game, 1);
		expect(loot(game)).toEqual(["gem"]);
		expect(game.shards).toBe(0);
		expect(game.nearby()).toBeNull();
		Object.assign(game.hero, { x: 200 });
		hold(game, 0.1);
		expect(loot(game)).toEqual([]);
		expect(bag(game)).toEqual(["gem"]);
		expect(game.shards).toBe(1);
	});

	test("one let go of on purpose is taken back by walking over it again", () => {
		let game = below({ bag: { size: "basic", items: [createGems(3)] } });
		game.dropItem("gem", 2);
		hold(game, 0.5);
		expect(loot(game)).toEqual(["gem"]);
		Object.assign(game.hero, { x: 100 });
		hold(game, 0.1);
		Object.assign(game.hero, { x: 160 });
		hold(game, 0.1);
		expect(game.progress.bag.items).toEqual([createGems(3)]);
	});
});

describe("what waits for the button", () => {
	test("walking over a piece never takes it, and the button does", () => {
		let game = below();
		lay(game, plainShield("new", "iron"), { x: 180, y: 130 });
		hold(game, 0.5, { move: { x: 1, y: 0 } });
		expect(loot(game)).toEqual(["new"]);
		Object.assign(game.hero, { x: 180, y: 130 });
		hold(game, 0.05);
		expect(game.nearby()).toMatchObject({ kind: "loot" });
		expect(count(press(game, "dodge"), "looted")).toBe(1);
		expect(bag(game)).toEqual(["new"]);
		expect(loot(game)).toEqual([]);
	});

	test("a grimoire waits too", () => {
		let game = below();
		lay(game, { type: "grimoire", id: "book", spell: "fireball" }, game.hero);
		hold(game, 0.5);
		expect(loot(game)).toEqual(["book"]);
		press(game, "dodge");
		expect(bag(game)).toEqual(["book"]);
		expect(game.fresh).toBeNull();
	});

	test("with a foe awake the button rolls", () => {
		let game = below();
		game.room.foes = [createFoe(1, "skeleton", { x: 260, y: 130 })];
		game.alert();
		lay(game, plainShield("new", "iron"), game.hero);
		press(game, "dodge");
		expect(game.hero.action.kind).toBe("dodge");
		expect(loot(game)).toEqual(["new"]);
	});

	test("a full bag says so each time, and never keeps the button from what is beside it", () => {
		let game = below({ bag: fullBag() });
		lay(game, plainShield("new", "iron"), game.hero);
		expect(count(press(game, "dodge"), "full")).toBe(1);
		expect(count(press(game, "dodge"), "full")).toBe(1);
		expect(loot(game)).toEqual(["new"]);
		game.room.fixtures.push({ kind: "campfire", x: game.hero.x + 20, y: game.hero.y });
		expect(game.nearby()).toMatchObject({ kind: "campfire" });
	});

	test("a piece that falls where nobody can walk lands on the closest ground", () => {
		let game = below();
		let { room } = game;
		let { columns, rows } = sizeOf(room);
		for (let x = TILE / 2; x < columns * TILE; x += TILE) {
			for (let y = TILE / 2; y < rows * TILE; y += TILE) {
				let at = landingFor(game, { x, y });
				let isNear = [-1, 0, 1].some((across) =>
					[-1, 0, 1].some((down) => !isSolid(room, at.x + across * TILE, at.y + down * TILE)),
				);
				expect(isNear).toBe(true);
			}
		}
		let middle = { x: 170, y: 130 };
		expect(landingFor(game, middle)).toEqual(middle);
	});
});

describe("wearing it at once", () => {
	test("the button of the belt puts on what was just taken, and the old one goes in the bag", () => {
		let game = below();
		let before = game.progress.gear.right!;
		lay(game, plainWeapon("new", "steel", "long-sword"), game.hero);
		press(game, "dodge");
		let events = press(game, "swap");
		expect(game.progress.gear.right).toMatchObject({ id: "new" });
		expect(bag(game)).toEqual([before.id]);
		expect(count(events, "dressed")).toBe(1);
		expect(count(events, "swapped")).toBe(0);
		expect(game.fresh).toBeNull();
	});

	test("the offer ends as soon as the character moves", () => {
		let game = below();
		lay(game, plainWeapon("new", "steel", "long-sword"), game.hero);
		press(game, "dodge");
		hold(game, 1);
		expect(game.fresh).not.toBeNull();
		hold(game, 0.1, { move: { x: 1, y: 0 } });
		expect(game.fresh).toBeNull();
		press(game, "swap");
		expect(bag(game)).toEqual(["new"]);
	});

	test("a direction still held from walking up to it gives some steps to answer", () => {
		let game = below();
		let move = { x: 1, y: 0 };
		lay(game, plainWeapon("new", "steel", "long-sword"), game.hero);
		press(game, "dodge", { move });
		hold(game, 0.1, { move });
		expect(game.fresh).not.toBeNull();
		let { x } = game.hero;
		while (game.hero.x - x < FINDS.walking) hold(game, 0.05, { move });
		expect(game.fresh).toBeNull();
	});

	test("armor waits for no foe to be awake, and a weapon does not", () => {
		let game = below();
		lay(game, plainArmor("boots", "iron", "feet"), game.hero);
		press(game, "dodge");
		game.room.foes = [createFoe(1, "skeleton", { x: 290, y: 60 })];
		game.alert();
		press(game, "swap");
		expect(game.progress.gear.feet).toBeNull();
		game.room.foes = [];
		press(game, "swap");
		expect(game.progress.gear.feet).toMatchObject({ id: "boots" });
	});

	test("with a full bag it goes on from the floor, and what comes off stays there", () => {
		let game = below({ bag: fullBag() });
		let before = game.progress.gear.right!;
		lay(game, plainWeapon("new", "steel", "long-sword"), game.hero);
		press(game, "dodge");
		let [dressed] = press(game, "swap").filter(({ kind }) => kind === "dressed");
		expect(dressed).toMatchObject({ item: { id: "new" }, left: { id: before.id } });
		expect(game.progress.gear.right).toMatchObject({ id: "new" });
		expect(loot(game)).toEqual([before.id]);
		expect(bag(game)).toHaveLength(BAGS.basic.slots);
	});

	test("a weapon for both hands takes off both, and loses neither", () => {
		let bagged = fullBag();
		bagged.items.pop();
		let game = below({ bag: bagged });
		let { left, right } = game.progress.gear;
		lay(game, plainWeapon("new", "steel", "heavy-sword"), game.hero);
		press(game, "dodge");
		press(game, "swap");
		expect(game.progress.gear).toMatchObject({ right: { id: "new" }, left: null });
		expect([...bag(game), ...loot(game)]).toEqual(expect.arrayContaining([left!.id, right!.id]));
	});

	test("a shield goes in the hand that has one", () => {
		let game = below();
		let { left, right } = game.progress.gear;
		game.progress.gear = { ...game.progress.gear, right: left, left: right };
		lay(game, plainShield("new", "iron"), game.hero);
		press(game, "dodge");
		press(game, "swap");
		expect(game.progress.gear).toMatchObject({ right: { id: "new" }, left: { id: right!.id } });
	});
});

describe("great finds", () => {
	test.each([
		["epic", false],
		["legendary", true],
		["mythic", true],
		["trophy", true],
		["set", true],
	] as const)("%s: %s", (rarity, expected) => {
		expect(isGreat(ranked(plainShield("one", "iron"), rarity))).toBe(expected);
	});

	test("the way out waits once for one left below, and lets the character go after", () => {
		let game = below();
		let stairs = game.rooms[0]!.fixtures.find(({ kind }) => kind === "stairs-up")!;
		game.current = 0;
		game.room.foes = [];
		lay(game, ranked(plainShield("great", "iron"), "legendary"), { x: 60, y: 60 });
		Object.assign(game.hero, { x: stairs.x, y: stairs.y + 4 });
		game.step(NO_CONTROLS);
		let [told] = game.takeEvents().filter(({ kind }) => kind === "left-behind");
		expect(told).toMatchObject({ count: 1, item: { id: "great" } });
		expect(game.place).toBe("floor");
		hold(game, 0.5);
		expect(game.place).toBe("floor");
		game.step({ ...NO_CONTROLS, dodge: true });
		expect(game.place).toBe("town");
	});

	test("an ordinary piece never holds the way out", () => {
		let game = below();
		let stairs = game.rooms[0]!.fixtures.find(({ kind }) => kind === "stairs-up")!;
		game.current = 0;
		game.room.foes = [];
		lay(game, plainShield("plain", "iron"), { x: 60, y: 60 });
		Object.assign(game.hero, { x: stairs.x, y: stairs.y + 4 });
		game.step(NO_CONTROLS);
		expect(game.place).toBe("town");
	});

	test("the stone tells how many would be lost, as it starts", () => {
		let game = below();
		lay(game, ranked(plainShield("great", "iron"), "legendary"), { x: 60, y: 60 });
		game.progress.belt = { ...game.progress.belt, stones: 1, selected: "stone" };
		game.step({ ...NO_CONTROLS, item: true });
		let told = game.takeEvents().find(({ kind }) => kind === "recalling");
		expect(told).toMatchObject({ count: 1 });
	});

	test("coming to another floor tells how many stay on the one left, which keeps them", () => {
		let game = below();
		let { rooms } = game;
		lay(game, ranked(plainShield("great", "iron"), "mythic"), { x: 60, y: 60 });
		game.takeEvents();
		game.travelTo(2);
		expect(game.takeEvents().find(({ kind }) => kind === "arrived")).toMatchObject({ count: 1 });
		game.travelTo(1);
		expect(greatIn(game.rooms)).toEqual(greatIn(rooms));
		expect(greatIn(game.rooms)).toHaveLength(1);
	});
});

test("a trip saved halfway keeps what waits on the floor and what was dropped on purpose", async () => {
	let game = below({ bag: { size: "basic", items: [createGems()] } });
	game.dropItem("gem");
	leaveItem(game, plainShield("new", "iron"), { x: 100, y: 130 });
	let { progress, seed } = game;
	let trip = game.describeTrip();
	let stored = JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip });
	let read = await readSave(stored);
	if (!isSuccess(read)) throw read.error;
	let next = new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
	next.room.foes = [];
	hold(next, 1);
	expect(loot(next).sort()).toEqual(["gem", "new"]);
});
