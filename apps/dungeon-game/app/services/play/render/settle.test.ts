/**
 * A weapon turns to its next movement over a few steps, around a hand that is already there, as far in a
 * slow frame as in a quick one, and turning to another side takes no time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, it } from "vitest";

import type { Game } from "~/app/services/game/engine";
import type { Controls, Facing, Gear } from "~/app/services/game/types";

import { NO_CONTROLS } from "~/app/services/game/engine";
import { arena, weapon } from "~/app/test/arena";

import { follow, settle } from "./settle";
import { stanceFor } from "./stance";

const FACINGS: readonly Facing[] = ["down", "right", "up", "left"];

/** Runs a step of the game as a page does. */
function step(game: Game, controls: Partial<Controls>): void {
	game.hero.stamina = 100;
	game.step({ ...NO_CONTROLS, ...controls });
	follow(game);
}

/** What the hands hold on the screen. */
function shown(game: Game) {
	return settle(game, stanceFor(game, 0)).held;
}

/** The widest angle the right hand's weapon turns between two frames of an attack and the rest after it. */
function widest(
	gear: Partial<Gear>,
	facing: Facing,
	controls: (frame: number) => Partial<Controls>,
): number {
	let game = arena(gear);
	game.hero.facing = facing;
	let last: number | null = null;
	let most = 0;
	for (let frame = 0; frame < 300; frame++) {
		step(game, controls(frame));
		let turn = shown(game).find(({ hand }) => hand === "right")?.turn;
		if (turn !== undefined && last !== null) {
			most = Math.max(most, Math.abs(Math.atan2(Math.sin(turn - last), Math.cos(turn - last))));
		}
		last = turn ?? null;
	}
	return most;
}

describe(settle, () => {
	it.each([
		"dagger",
		"short-sword",
		"long-sword",
		"heavy-sword",
		"hammer",
		"spear",
		"trident",
	] as const)("never lets a %s jump to another angle", (kind) => {
		for (let facing of FACINGS) {
			let chain = (frame: number) => ({ right: frame < 200 && frame % 8 < 4 });
			let charged = (frame: number) => ({ right: frame < 150 });
			expect(widest({ right: weapon(kind) }, facing, chain)).toBeLessThan(1.3);
			expect(widest({ right: weapon(kind) }, facing, charged)).toBeLessThan(1.4);
		}
	});

	it("never lets a weapon jump when the hands take turns", () => {
		let gear = { right: weapon("long-sword"), left: weapon("dagger", "left") };
		for (let facing of FACINGS) {
			let turns = (frame: number) => ({ right: frame % 8 < 4, left: frame % 8 >= 4 });
			expect(widest(gear, facing, turns)).toBeLessThan(1.3);
		}
	});

	it("has a weapon in the same place however slow the frames are", () => {
		for (let facing of FACINGS) {
			let [quick, slow] = [arena({ right: weapon("hammer") }), arena({ right: weapon("hammer") })];
			quick.hero.facing = facing;
			slow.hero.facing = facing;
			for (let frame = 0; frame < 300; frame++) {
				let controls = { right: frame < 200 && frame % 8 < 4 };
				step(quick, controls);
				step(slow, controls);
				let place = shown(quick);
				if (frame % 6 === 5) expect(shown(slow)).toEqual(place);
			}
		}
	});

	it("keeps the hand where the body has it", () => {
		let game = arena({ right: weapon("long-sword") });
		step(game, {});
		step(game, { right: true });
		let own = stanceFor(game, 0);
		expect(shown(game).map(({ x, y }) => [x, y])).toEqual(own.held.map(({ x, y }) => [x, y]));
	});

	it("turns to another side at once", () => {
		let game = arena({ right: weapon("long-sword") });
		step(game, {});
		step(game, { right: true });
		game.hero.facing = "up";
		expect(shown(game)).toEqual(stanceFor(game, 0).held);
	});
});
