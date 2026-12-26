/**
 * Checks the nave of the church: a place for each god that never changes, one altar at a time within
 * reach, a clear aisle about as long as it was asked for, the altar of nobody at its end, and the memorial.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { GodId } from "./types";

import { ALMS, CRYSTAL_PRICE, FIXED_STEP } from "./balance";
import {
	CHURCH_DOOR,
	COLUMN_ROWS,
	createChurch,
	DAIS,
	FAR_ALTAR,
	MEMORIAL,
	naveOf,
	PAIRS,
	statueSpot,
} from "./church";
import { Game, NO_CONTROLS } from "./engine";
import { isSolid, ROOM, TILE } from "./floor";
import { fixtureNear, REACH } from "./reach";
import { itemPrice } from "./trade";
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
	test("are the same ones on each side", () => {
		expect(wingOf("right")).toEqual([
			"tyr",
			"neith",
			"kagutsuchi",
			"athena",
			"thor",
			"shu",
			"amaterasu",
			"ogun",
			"cernunnos",
			"loki",
		]);
		expect(wingOf("left")).toEqual([
			"hermes",
			"pollux",
			"skadi",
			"illapa",
			"hecate",
			"pachamama",
			"morrigan",
			"hades",
			"odin",
			"hephaestus",
		]);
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

describe("the length of the nave", () => {
	test("is the one of today for as many gods as there are", () => {
		let nave = naveOf(Math.ceil(GODS.length / 2));
		expect(nave).toMatchObject({ pairs: PAIRS, columns: COLUMN_ROWS });
		expect(createChurch().tiles).toHaveLength(nave.rows);
		expect(PAIRS.at(-1)).toBe(9);
	});

	test("grows at its far end for twenty, and leaves everybody as far from the door as they were", () => {
		let [now, next] = [naveOf(8), naveOf(10)];
		let fromDoor = ({ pairs, rows }: typeof now) => pairs.map((row) => rows - row);
		expect(fromDoor(next).slice(0, 8)).toEqual(fromDoor(now));
		expect(next.pairs).toHaveLength(10);
		expect(next.pairs.at(-1)).toBe(now.pairs.at(-1));
		expect(next.pairs.at(-1)! - DAIS.rows).toBeGreaterThan(FAR_ALTAR.row);
	});
});

describe("the aisle", () => {
	test.each([
		["running", true, 6, 10],
		["on foot", false, 9, 13],
	] as const)(
		"takes a few seconds %s, with nothing in the way and no stamina spent",
		(_, run, least, most) => {
			let game = inside();
			let { stamina } = game.hero;
			let seconds = 0;
			while (game.hero.y > (FAR_ALTAR.row + 2) * TILE && seconds < 20) {
				game.step({ ...NO_CONTROLS, move: { x: 0, y: -1 }, run });
				seconds += FIXED_STEP;
			}

			expect(seconds).toBeGreaterThan(least);
			expect(seconds).toBeLessThan(most);
			expect(game.hero.stamina).toBe(stamina);
		},
	);

	test("brings the ten gods who were here first closer to the door than anybody else", () => {
		for (let god of GODS.slice(0, 10)) {
			let altar = altars().find((one) => one.god === god)!;
			expect(altar.y, god).toBeGreaterThanOrEqual((PAIRS[4]! + 1) * TILE);
		}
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

describe("the memorial", () => {
	let at = { x: (MEMORIAL.column + MEMORIAL.columns / 2) * TILE, y: 4 * TILE + 10 };

	test.each([null, "tyr"] as const)(
		"holds the game while it is read, with %s as the god",
		(god) => {
			let game = inside(god);
			Object.assign(game.hero, at);
			expect(isSolid(game.room, at.x, at.y)).toBe(false);
			expect(fixtureNear(game)?.kind).toBe("memorial");
			use(game);
			expect(game).toMatchObject({ isRemembering: true, isPaused: true });

			game.closeMemorial();
			expect(game.isPaused).toBe(false);
			use(game);
			expect(game.isRemembering).toBe(true);
		},
	);

	test("is out of reach of every altar, and every altar of it", () => {
		let game = inside();
		for (let altar of [...altars(), ...game.room.fixtures.filter(({ kind }) => kind === "door")])
			expect(Math.hypot(altar.x - at.x, altar.y - at.y)).toBeGreaterThan(REACH.altar);
	});
});

describe("the potions of the far altar", () => {
	/** A game before the far altar, with an empty belt and not a coin. */
	function broke(): Game {
		let game = inside("tyr");
		Object.assign(game.hero, { x: CHURCH_DOOR.x, y: (FAR_ALTAR.row + 1) * TILE + 12 });
		game.progress.belt.potions = 0;
		Object.assign(game.progress, { coins: 0, crystals: 0 });
		game.progress.economy.savings = 0;
		return game;
	}

	/** Uses the altar and answers what it did. */
	function useAltar(game: Game): "alms" | "beheld" | undefined {
		use(game);
		let kinds = game.takeEvents().map(({ kind }) => kind);
		return (["alms", "beheld"] as const).find((kind) => kinds.includes(kind));
	}

	test("go to whoever has none and is a coin short of one, once until they are used", () => {
		let game = broke();
		game.progress.coins = itemPrice("potion", game.progress) - 1;
		let { coins } = game.progress;

		expect(useAltar(game)).toBe("alms");
		expect(game.progress.belt.potions).toBe(ALMS);
		expect(game.progress.coins).toBe(coins);
		expect(useAltar(game)).toBe("beheld");
		expect(game.progress.belt.potions).toBe(ALMS);

		game.progress.belt.potions = 0;
		expect(useAltar(game)).toBe("alms");
	});

	test("stay there for whoever has one left", () => {
		let game = broke();
		game.progress.belt.potions = 1;
		expect(useAltar(game)).toBe("beheld");
		expect(game.progress.belt.potions).toBe(1);
	});

	test.each(["coins", "savings", "crystals"] as const)(
		"stay there for who can pay with %s",
		(kind) => {
			let game = broke();
			let price = itemPrice("potion", game.progress);
			if (kind === "coins") game.progress.coins = price;
			else if (kind === "savings") game.progress.economy.savings = price;
			else game.progress.crystals = Math.ceil(price / CRYSTAL_PRICE);

			expect(useAltar(game)).toBe("beheld");
			expect(game.progress.belt.potions).toBe(0);
		},
	);

	test("wait until the Guild has registered the character, which gives its own", () => {
		let game = broke();
		game.progress.registered = false;
		expect(useAltar(game)).toBe("beheld");
		expect(game.progress.belt.potions).toBe(0);
	});
});
