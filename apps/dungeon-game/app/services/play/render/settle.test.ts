/**
 * A weapon turns to its next movement over a few frames, around a hand that is already there, and
 * turning to another side takes no time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, it } from "vitest";

import type { Controls, Facing, Gear } from "~/app/services/game/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { NO_CONTROLS } from "~/app/services/game/engine";
import { arena, weapon } from "~/app/test/arena";

import { settle } from "./settle";
import { stanceFor } from "./stance";

const FACINGS: readonly Facing[] = ["down", "right", "up", "left"];

/** The widest angle the main weapon turns between two frames of an attack and the rest after it. */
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
		game.hero.stamina = 100;
		game.step({ ...NO_CONTROLS, ...controls(frame) });
		let time = frame * FIXED_STEP;
		let turn = settle(game, stanceFor(game, time), time).held.find(
			({ hand }) => hand === "main",
		)?.turn;
		if (turn !== undefined && last !== null) {
			most = Math.max(most, Math.abs(Math.atan2(Math.sin(turn - last), Math.cos(turn - last))));
		}
		last = turn ?? null;
	}
	return most;
}

describe(settle, () => {
	it.each(["dagger", "short-sword", "long-sword", "heavy-sword", "hammer", "spear"] as const)(
		"never lets a %s jump to another angle",
		(kind) => {
			for (let facing of FACINGS) {
				let chain = (frame: number) => ({ attack: frame < 200 && frame % 8 < 4 });
				let charged = (frame: number) => ({ attack: frame < 150 });
				expect(widest({ main: weapon(kind) }, facing, chain)).toBeLessThan(1.3);
				expect(widest({ main: weapon(kind) }, facing, charged)).toBeLessThan(1.4);
			}
		},
	);

	it("never lets a weapon jump when the hands take turns", () => {
		let gear = { main: weapon("long-sword"), off: weapon("dagger", "off") };
		for (let facing of FACINGS) {
			let turns = (frame: number) => ({ attack: frame % 8 < 4, block: frame % 8 >= 4 });
			expect(widest(gear, facing, turns)).toBeLessThan(1.3);
		}
	});

	it("keeps the hand where the body has it", () => {
		let game = arena({ main: weapon("long-sword") });
		settle(game, stanceFor(game, 0), 0);
		game.step({ ...NO_CONTROLS, attack: true });
		let own = stanceFor(game, FIXED_STEP);
		let { held } = settle(game, own, FIXED_STEP);
		expect(held.map(({ x, y }) => [x, y])).toEqual(own.held.map(({ x, y }) => [x, y]));
	});

	it("turns to another side at once", () => {
		let game = arena({ main: weapon("long-sword") });
		settle(game, stanceFor(game, 0), 0);
		game.hero.facing = "up";
		let own = stanceFor(game, FIXED_STEP);
		expect(settle(game, own, FIXED_STEP).held).toEqual(own.held);
	});
});
