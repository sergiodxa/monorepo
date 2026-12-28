/**
 * Checks the church: one short room with a statue of nobody, a clear way from its door to the altar, the
 * potions on it, the memorial, and waking up there after a fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { goDown, readyProgress } from "../../test/game";

import type { GodId, Progress } from "./types";

import { ALMS, CRYSTAL_PRICE, FIXED_STEP } from "./balance";
import {
	BEFORE_STATUE,
	CHURCH_DOOR,
	createChurch,
	FAR_ALTAR,
	MEMORIAL,
	STATUE_SPOT,
} from "./church";
import { Game, NO_CONTROLS } from "./engine";
import { isSolid, ROOM, TILE } from "./floor";
import { fixtureNear, REACH } from "./reach";
import { itemPrice } from "./trade";
import { GODS } from "./types";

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

describe("the room", () => {
	test("is about a window of the game, so the statue is seen from the door", () => {
		let { tiles } = createChurch();
		expect(new Set(tiles.map((row) => row.length)).size).toBe(1);
		expect(tiles.length).toBeLessThan(ROOM.rows * 1.5);
		expect(isSolid(createChurch(), STATUE_SPOT.x, STATUE_SPOT.y - 8)).toBe(true);
	});

	test("has nothing to choose, whoever the god is", () => {
		for (let god of [null, ...GODS]) {
			let kinds = inside(god).room.fixtures.map(({ kind }) => kind);
			expect(new Set(kinds)).toEqual(new Set(["door", "high-altar", "memorial"]));
			expect(kinds).toHaveLength(3);
		}
	});

	test("is walked from the door to the altar with nothing in the way", () => {
		let game = inside();
		let seconds = 0;
		while (game.hero.y > (FAR_ALTAR.row + 2) * TILE && seconds < 5) {
			game.step({ ...NO_CONTROLS, move: { x: 0, y: -1 } });
			seconds += FIXED_STEP;
		}
		expect(seconds).toBeLessThan(2);
	});
});

describe("after a fall", () => {
	/** A character who has just fallen on a floor, with a potion or without. */
	function fallen(change: Partial<Progress> = {}): Game {
		let game = new Game(3, { ...readyProgress(), god: "tyr", ...change });
		goDown(game);
		game.rescue();
		return game;
	}

	test("the character wakes before the statue, a day later and with their wounds healed", () => {
		let game = fallen({ day: 4 });

		expect(game).toMatchObject({ place: "interior", building: "church", trip: { attempt: null } });
		expect(game.hero).toMatchObject({ ...BEFORE_STATUE, wounds: 0 });
		expect(game.progress.day).toBe(5);
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("rescued");
	});

	test("the potions of the altar are one press away for whoever cannot pay for one", () => {
		let game = fallen();
		game.people = [];
		game.progress.belt.potions = 0;
		Object.assign(game.progress, { coins: 0, crystals: 0 });
		game.progress.economy.savings = 0;

		expect(fixtureNear(game)?.kind).toBe("high-altar");
		use(game);
		expect(game.progress.belt.potions).toBe(ALMS);
	});

	test("the door leads to the streets, and nobody who prays stands in the way", () => {
		for (let day = 1; day < 60; day++) {
			let game = fallen({ day });
			for (let time = 0; time < 3 && game.place !== "town"; time += FIXED_STEP) {
				game.step({ ...NO_CONTROLS, move: { x: 0, y: 1 } });
			}
			expect(game.place, `day ${day}`).toBe("town");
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
		expect(game).toMatchObject({ prayer: null, isPaused: false });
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

	test("is out of reach of the altar and of the door", () => {
		for (let { kind, x, y } of createChurch().fixtures) {
			if (kind === "memorial") continue;
			expect(Math.hypot(x - at.x, y - at.y), kind).toBeGreaterThan(REACH.fixture);
		}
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
