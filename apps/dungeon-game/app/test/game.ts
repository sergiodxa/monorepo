/**
 * The way between the bed and the dungeon for tests that care about what happens below: a
 * playthrough at home, the trip down to floor 1 and the one back, through whichever doors stand
 * between, so those tests hold when the way changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect } from "vitest";

import type { Fixture } from "../services/game/types";

import { Game, newProgress, NO_CONTROLS } from "../services/game/engine";

/** A playthrough that has just woken up at home. */
export function startGame(seed: number, progress = newProgress()): Game {
	return new Game(seed, progress);
}

/** Stands the character beside a way out and presses the button that takes it. */
function take(game: Game, way: Fixture, below: number): void {
	game.people = [];
	Object.assign(game.hero, { x: way.x, y: way.y + below });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Goes down from home, or from the streets, to the entrance of floor 1. */
export function goDown(game: Game): void {
	if (game.place === "home")
		take(
			game,
			game.room.fixtures.find((one) => one.kind === "door")!,
			-8,
		);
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
