/**
 * Checks the nave of the church: a place for each god that never changes, one altar at a time within
 * reach, a clear aisle about as long as it was asked for, and the altar of nobody at its end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { GodId } from "./types";

import { FIXED_STEP } from "./balance";
import { CHURCH_DOOR, createChurch, DAIS, FAR_ALTAR, PAIRS, statueSpot } from "./church";
import { Game, NO_CONTROLS } from "./engine";
import { isSolid, ROOM, TILE } from "./floor";
import { fixtureNear } from "./reach";
import { GODS } from "./types";

/** The altars of the gods. */
function altars() {
	return createChurch().fixtures.filter(({ kind }) => kind === "altar");
}

/** The gods of a side, from the door to the far end. */
function wingOf(faces: "left" | "right"): (GodId | undefined)[] {
	return altars()
		.filter((altar) => altar.faces === faces)
		.sort((one, other) => other.y - one.y)
		.map(({ god }) => god);
}

/** A game that has just come into the church, alone. */
function inside(god: GodId | null = null): Game {
	let game = new Game(3, { ...readyProgress(), god }, { from: "church" });
	game.people = [];
	return game;
}

/** Presses the button that uses what is near, and lets it go. */
function use(game: Game): void {
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

describe("the places of the gods", () => {
	test("are five on each side, always the same ones", () => {
		expect(wingOf("right")).toEqual(["tyr", "neith", "kagutsuchi", "athena", "thor"]);
		expect(wingOf("left")).toEqual(["hermes", "pollux", "skadi", "illapa", "hecate"]);
		expect(altars()).toHaveLength(GODS.length);
	});

	test("have each statue behind its altar, turned to the aisle, on solid ground", () => {
		let room = createChurch();
		for (let altar of altars()) {
			let statue = statueSpot(altar);
			expect(Math.sign(altar.x - statue.x)).toBe(altar.faces === "right" ? 1 : -1);
			expect(Math.sign(CHURCH_DOOR.x - statue.x)).toBe(altar.faces === "right" ? 1 : -1);
			expect(isSolid(room, statue.x, statue.y - 8), altar.god).toBe(true);
		}
	});
});

describe("the aisle", () => {
	test("takes from six to eight seconds on foot, with nothing in the way", () => {
		let game = inside();
		let seconds = 0;
		while (game.hero.y > (FAR_ALTAR.row + 2) * TILE && seconds < 20) {
			game.step({ ...NO_CONTROLS, move: { x: 0, y: -1 } });
			seconds += FIXED_STEP;
		}

		expect(seconds).toBeGreaterThan(6);
		expect(seconds).toBeLessThan(8);
	});

	test("is wider than a screen, and much longer", () => {
		let { tiles } = createChurch();
		expect(new Set(tiles.map((row) => row.length)).size).toBe(1);
		expect(tiles[0]!.length).toBeGreaterThan(ROOM.columns);
		expect(tiles.length).toBeGreaterThan(ROOM.rows * 3);
	});
});

describe("a statue", () => {
	test.each(altars())("of $god can be walked around", ({ faces, x, y }) => {
		let game = inside();
		let side = faces === "right" ? -1 : 1;
		let statue = statueSpot({ faces, x, y });
		let behind = { x: statue.x, y: y - DAIS.rows * TILE - 6 };
		let wall = { x: statue.x + side * (DAIS.columns / 2 + 1) * TILE, y };
		for (let place of [behind, wall, { x: statue.x, y: y + 10 }]) {
			expect(isSolid(game.room, place.x, place.y)).toBe(false);
		}
	});
});

describe("the altar in reach", () => {
	test("is used from the aisle, and never from behind its statue", () => {
		let game = inside();
		for (let altar of altars()) {
			let { x } = statueSpot(altar);
			Object.assign(game.hero, { x, y: altar.y - DAIS.rows * TILE - 2 });
			expect(fixtureNear(game), altar.god).toBeNull();
		}
	});

	test("is each god's own, a couple of steps off the carpet before its statue", () => {
		let game = inside();
		for (let { faces, god, y } of altars()) {
			let edge = CHURCH_DOOR.x + (faces === "right" ? -30 : 30);
			Object.assign(game.hero, { x: edge, y });
			expect(fixtureNear(game)?.god).toBe(god);
		}
	});

	test("goes from one god to nobody before it is another's, all along each side", () => {
		let game = inside();
		for (let side of [-1, 1]) {
			let met: (GodId | null)[] = [];
			for (let y = CHURCH_DOOR.y - 30; y > (PAIRS.at(-1)! - 1) * TILE; y--) {
				Object.assign(game.hero, { x: CHURCH_DOOR.x + side * 40, y });
				let god = fixtureNear(game)?.god ?? null;
				if (god !== met.at(-1)) met.push(god);
			}
			let wing = wingOf(side < 0 ? "right" : "left");
			expect(met.filter((god) => god !== null)).toEqual(wing);
			for (let [index, god] of met.slice(1).entries()) {
				expect(god === null || met[index] === null).toBe(true);
			}
		}
	});
});

describe("the altar at the far end", () => {
	test.each([null, "tyr"] as const)("is only looked at, with %s as the god", (god) => {
		let game = inside(god);
		Object.assign(game.hero, { x: CHURCH_DOOR.x, y: (FAR_ALTAR.row + 1) * TILE + 12 });
		expect(fixtureNear(game)?.kind).toBe("high-altar");
		use(game);

		expect(game.takeEvents().map(({ kind }) => kind)).toContain("beheld");
		expect(game).toMatchObject({ choosing: null, prayer: null, isPaused: false });
		expect(game.progress.god).toBe(god);
	});
});
