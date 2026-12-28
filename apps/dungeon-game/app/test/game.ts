/**
 * The way between the bed and the dungeon for tests that care about what happens below: a
 * playthrough at home, the trip down to floor 1 and the one back, through whichever doors stand
 * between, so those tests hold when the way changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect } from "vitest";

import type { GearKind, Hand, Slot } from "../services/game/types";
import type { Fixture, Progress } from "../services/game/types";

import { Game, newProgress, NO_CONTROLS } from "../services/game/engine";
import { STEPS } from "../services/game/floor";
import { startingBelt, startingGear } from "../services/game/gear";
import { openingOf, sideTowards } from "../services/game/homes";
import { wayTo } from "../services/game/movement";

/** Where the tests wear each piece the smith makes. */
export const PLACE = {
	sword: { slot: "right", hand: "right" },
	armor: { slot: "body", hand: undefined },
	shield: { slot: "left", hand: "left" },
} as const satisfies Record<GearKind, { slot: Slot; hand: Hand | undefined }>;

/**
 * The first day of a character who is already registered, with a sword, a shield and two potions, for the
 * tests about anything but how a playthrough begins. It takes what a new playthrough takes.
 */
export function readyProgress(from: Parameters<typeof newProgress>[0] = {}): Progress {
	let progress = newProgress(from);
	return { ...progress, registered: true, gear: startingGear(), belt: startingBelt() };
}

/** A playthrough that has just woken up at home. */
export function startGame(seed: number, progress = readyProgress()): Game {
	return new Game(seed, progress);
}

/** The growth of a character of a level, for whom the Guild opens the floors down to it. */
export function growthAt(level: number): Progress["growth"] {
	let layers = Array.from({ length: level - 1 }, () => ({ ...newProgress().attributes }));
	return { ...newProgress().growth, layers };
}

/** Stands the character beside a way out and presses the button that takes it. */
function take(game: Game, way: Fixture, below: number): void {
	game.people = [];
	Object.assign(game.hero, { x: way.x, y: way.y + below });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Goes down from home, from another house or from the streets, to the entrance of floor 1. */
export function goDown(game: Game): void {
	if (game.place === "home" || game.place === "interior") {
		game.current = 0;
		take(
			game,
			game.room.fixtures.find((one) => one.kind === "door")!,
			-8,
		);
	}
	take(
		game,
		game.room.fixtures.find((one) => one.kind === "dungeon")!,
		11,
	);
	expect(game).toMatchObject({ place: "floor", floor: 1 });
}

/** Goes from the streets back into the home. */
export function goHome(game: Game): void {
	expect(game.place).toBe("town");
	take(
		game,
		game.room.fixtures.find((one) => one.building === "home")!,
		11,
	);
	expect(game).toMatchObject({ place: "home", floor: 0 });
}

/**
 * Walks through the rooms of the home, with nothing but the direction held, until something of a kind is
 * what the button would use. It goes through the openings, so it fails when one leads nowhere.
 */
export function walkHomeTo(game: Game, kind: Fixture["kind"]): void {
	let goal = game.rooms.findIndex(({ fixtures }) => fixtures.some((one) => one.kind === kind));
	for (let i = 0; i < 1800 && (game.current !== goal || game.nearby()?.kind !== kind); i++) {
		let { hero, room, rooms } = game;
		let side = sideTowards(rooms, game.current, goal);
		let to = room.fixtures.find((one) => one.kind === kind);
		let move = to === undefined ? NO_CONTROLS.move : wayTo(room, hero, to);
		if (side !== null) {
			let opening = openingOf(room, side);
			let isThere = Math.hypot(opening.x - hero.x, opening.y - hero.y) < 20;
			move = isThere ? STEPS[side] : wayTo(room, hero, opening);
		}
		game.step({ ...NO_CONTROLS, move });
	}
	expect(game).toMatchObject({ place: "home", current: goal });
	expect(game.nearby()?.kind).toBe(kind);
}
