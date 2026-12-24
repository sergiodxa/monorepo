/**
 * A weapon turns to its next movement over a few frames, around a hand that is already there, and
 * turning to another side takes no time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, it } from "vitest";

import type { WeaponKind } from "~/app/services/game/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { NO_CONTROLS } from "~/app/services/game/engine";
import { arena, weapon } from "~/app/test/arena";

import { settle } from "./settle";
import { stanceFor } from "./stance";

/** The widest angle a weapon turns between two frames of a chain of hits and the rest after it. */
function widest(kind: WeaponKind): number {
	let game = arena({ main: weapon(kind) });
	let last: number | null = null;
	let most = 0;
	for (let frame = 0; frame < 300; frame++) {
		game.hero.stamina = 100;
		game.step({ ...NO_CONTROLS, attack: frame < 200 && frame % 8 < 4 });
		let time = frame * FIXED_STEP;
		let turn = settle(game, stanceFor(game, time), time).held[0]?.turn ?? null;
		if (turn !== null && last !== null) {
			most = Math.max(most, Math.abs(Math.atan2(Math.sin(turn - last), Math.cos(turn - last))));
		}
		last = turn;
	}
	return most;
}

describe(settle, () => {
	it.each(["dagger", "short-sword", "long-sword", "heavy-sword", "hammer", "spear"] as const)(
		"never lets a %s jump to another angle",
		(kind) => {
			expect(widest(kind)).toBeLessThan(1.3);
		},
	);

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
