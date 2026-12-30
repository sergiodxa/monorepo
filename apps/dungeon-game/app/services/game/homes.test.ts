/**
 * The rooms of every home, walked with the buttons: everything in them is reached on foot from the street
 * and the way back is open, the character wakes up beside the bed, and the button uses what is closest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, goHome, readyProgress, walkHomeTo } from "../../test/game";
import { BEFORE_LIBRARY } from "../../test/old-save";

import type { Fixture, Progress, Side } from "./types";

import { HOMES } from "./economy/balance";
import { chestSlots, hasShowcase } from "./economy/home";
import { HOME_STAGES } from "./economy/state";
import { Game, NO_CONTROLS } from "./engine";
import { OPPOSITE, STEPS } from "./floor";
import { bedsideOf, createHomeOf, openingOf } from "./homes";
import { capacityOf, moveItem } from "./inventory";
import { createGems } from "./items";
import { fits } from "./movement";
import { readSave } from "./save";
import { HOME_SPOT } from "./start";

/** What is in each room of each home, from the entrance on. */
const LAYOUT = {
	room: [["bed", "statue", "chest", "bookcase", "door"]],
	cottage: [["bed", "statue", "chest", "bookcase", "door"]],
	house: [
		["statue", "bookcase", "door"],
		["bed", "chest"],
	],
	"large-house": [["statue", "bookcase", "showcase", "door"], ["bed"], ["chest"]],
	mansion: [["statue", "showcase", "door"], ["bed"], ["chest"], ["bookcase"]],
} as const satisfies Record<(typeof HOME_STAGES)[number], Fixture["kind"][][]>;

/** A game inside a home, by the door to the street. */
function inside(stage: (typeof HOME_STAGES)[number]): Game {
	let progress = readyProgress();
	progress.economy.home = stage;
	let game = new Game(3, progress);
	game.current = 0;
	Object.assign(game.hero, HOME_SPOT.door);
	return game;
}

/** Presses the button that uses things, and lets it go. */
function use(game: Game): void {
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Comes back up from floor 1 by its stairs, and in from the street. */
function goHomeByStairs(game: Game): void {
	game.travelTo(0);
	goHome(game);
}

describe.each(HOME_STAGES)("the chest of the %s", (stage) => {
	test("opens on foot from the door and holds the game until it is closed", () => {
		let game = inside(stage);
		walkHomeTo(game, "chest");
		use(game);
		expect(game).toMatchObject({ storing: true, isPaused: true });
		expect(game.takeEvents().map(({ kind }) => kind)).not.toContain("unlocked");

		let { x, y } = game.hero;
		for (let i = 0; i < 30; i++) game.step({ ...NO_CONTROLS, move: { x: 0, y: 1 } });
		expect(game.hero).toMatchObject({ x, y });

		game.closeChest();
		for (let i = 0; i < 30; i++) game.step({ ...NO_CONTROLS, move: { x: 0, y: 1 } });
		expect(game.hero.y).toBeGreaterThan(y);
		walkHomeTo(game, "chest");
		use(game);
		expect(game.storing).toBe(true);
	});

	test("holds as much as the home gives it", () => {
		let { progress } = inside(stage);
		expect(capacityOf(progress, "chest")).toBe(chestSlots(progress.economy));
	});
});

describe.each(HOME_STAGES)("the rooms of the %s", (stage) => {
	test("have each thing in its place", () => {
		let kinds = createHomeOf(stage).map(({ fixtures }) => fixtures.map(({ kind }) => kind));
		expect(kinds).toEqual(LAYOUT[stage]);
	});

	test("lead on foot from the street to everything, and back out", () => {
		let kinds = ["statue", "bed", "chest", "bookcase"] as const;
		let has = hasShowcase(inside(stage).progress.economy);
		for (let kind of has ? ([...kinds, "showcase"] as const) : kinds) {
			let game = inside(stage);
			walkHomeTo(game, kind);
			walkHomeTo(game, "door");
			for (let i = 0; i < 90 && game.place === "home"; i++) {
				let across = HOME_SPOT.door.x - game.hero.x;
				let isAside = Math.abs(across) > 4;
				let move = isAside ? { x: Math.sign(across), y: 0 } : { x: 0, y: 1 };
				game.step({ ...NO_CONTROLS, move });
			}
			expect(game.place, kind).toBe("town");
		}
	});

	test("open to each other in the same place, from both sides", () => {
		let rooms = createHomeOf(stage);
		for (let room of rooms) {
			for (let [side, next] of Object.entries(room.doors) as [Side, number][]) {
				let other = rooms[next]!;
				expect(other.doors[OPPOSITE[side]]).toBe(room.id);
				let step = STEPS[side];
				expect(other.at).toEqual({ x: room.at.x + step.x, y: room.at.y + step.y });
				let [here, there] = [openingOf(room, side), openingOf(other, OPPOSITE[side])];
				expect(step.x === 0 ? there.x : there.y).toBe(step.x === 0 ? here.x : here.y);
			}
		}
	});

	test("have the character wake up beside the bed, on a new day too", () => {
		let progress = readyProgress();
		progress.economy.home = stage;
		let game = new Game(3, progress);
		expect(game.nearby()?.kind).toBe("bed");
		let { room, ...spot } = bedsideOf(game.rooms);
		expect(game).toMatchObject({ current: room, hero: spot });
		expect(fits(game.room, game.hero)).toBe(true);

		use(game);
		expect(game).toMatchObject({ current: room, hero: spot, progress: { day: 2 } });
	});

	test("take back whoever walks in by the door", () => {
		let game = inside(stage);
		goDown(game);
		goHomeByStairs(game);
		expect(game).toMatchObject({ current: 0, hero: HOME_SPOT.door });
		walkHomeTo(game, "statue");
	});

	test("open the bookcase, which holds the game until it is closed", () => {
		let game = inside(stage);
		walkHomeTo(game, "bookcase");
		use(game);
		expect(game).toMatchObject({ browsing: true, storing: false, isPaused: true });
		game.closeLibrary();
		expect(game.isPaused).toBe(false);
	});

	test.runIf(HOMES[stage].showcase)(
		"open the showcase, which holds the game until it is closed",
		() => {
			let game = inside(stage);
			walkHomeTo(game, "showcase");
			use(game);
			expect(game).toMatchObject({
				admiring: true,
				browsing: false,
				storing: false,
				isPaused: true,
			});
			game.closeCollection();
			expect(game.isPaused).toBe(false);
		},
	);

	test("use what the character stands in front of", () => {
		for (let room of createHomeOf(stage)) {
			let game = inside(stage);
			game.current = room.id;
			for (let { kind, x } of room.fixtures) {
				if (kind !== "chest" && kind !== "bookcase" && kind !== "showcase") continue;
				for (let aside = -8; aside <= 8; aside += 2) {
					Object.assign(game.hero, { x: x + aside, y: 104 });
					expect(game.nearby()?.kind, `${kind} ${aside}`).toBe(kind);
				}
			}
		}
	});

	test("open a playthrough saved before they were several, with all it had", async () => {
		let old = JSON.parse(BEFORE_LIBRARY) as { progress: Progress };
		old.progress.economy.home = stage;
		old.progress.chest.items = [createGems(3)];
		let read = await readSave(JSON.stringify(old));
		if (isFailure(read)) throw read.error;
		let { progress, seed } = read.data;
		let game = new Game(seed, progress);
		expect(game.nearby()?.kind).toBe("bed");
		walkHomeTo(game, "chest");
		expect(progress).toMatchObject({
			coins: old.progress.coins,
			economy: { home: stage },
			chest: { items: [createGems(3)] },
		});
		expect(progress.bag.items).toHaveLength(old.progress.bag.items.length);
	});
});

test("walking from one room to the next holds the way of the direction and goes nowhere else", () => {
	let game = inside("mansion");
	Object.assign(game.hero, { x: 14, y: 116 });
	for (let i = 0; i < 60; i++) game.step({ ...NO_CONTROLS, move: { x: -1, y: 0 } });
	expect(game.current).toBe(1);
	expect(game.hero.x).toBeLessThan(306);
	expect(game.hero.x).toBeGreaterThan(200);
	expect(game.takeEvents().filter(({ kind }) => kind === "travelled")).toHaveLength(1);
});

test("what is put in the chest stays home through a trip", () => {
	let game = inside("room");
	game.progress.bag.items = [createGems(3)];
	walkHomeTo(game, "chest");
	use(game);
	expect(isFailure(moveItem(game.progress, "gem", "chest"))).toBe(false);
	game.closeChest();
	goDown(game);

	expect(game.progress.bag.items).toEqual([]);
	expect(game.progress.chest.items).toEqual([createGems(3)]);
});
