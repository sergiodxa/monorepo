/**
 * Every weapon, struck through its whole chain and charged, has a drawing in the four directions: the
 * chains are of different lengths, and a hit past the third once stopped the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, it } from "vitest";

import type { Controls, Facing, Gear, WeaponKind } from "~/app/services/game/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { NO_CONTROLS } from "~/app/services/game/engine";
import { isFinisher } from "~/app/services/game/weapons/chain";
import { arena, hold, weapon } from "~/app/test/arena";

import { chargeOf, shieldPlace, stanceFor } from "./stance";

const FACINGS: readonly Facing[] = ["down", "right", "up", "left"];

const WEAPONS: readonly WeaponKind[] = [
	"dagger",
	"short-sword",
	"long-sword",
	"heavy-sword",
	"hammer",
	"spear",
	"trident",
	"sling",
	"chakram",
	"bow",
	"cestus",
];

/** Plays with the same buttons and answers the steps of the hits it saw, drawing every moment. */
function drawn(
	gear: Partial<Gear>,
	facing: Facing,
	controls: (frame: number) => Partial<Controls>,
): Set<number> {
	let game = arena(gear);
	let steps = new Set<number>();
	game.hero.facing = facing;
	for (let frame = 0; frame < 240; frame++) {
		game.hero.stamina = 100;
		game.step({ ...NO_CONTROLS, ...controls(frame) });
		let stance = stanceFor(game, frame * FIXED_STEP);
		for (let { turn, x, y } of [
			...stance.held,
			...stance.fists.map((at) => ({ ...at, turn: 0 })),
		]) {
			expect([turn, x, y].every(Number.isFinite)).toBe(true);
		}
		if (game.hero.action.kind === "swing") steps.add(game.hero.action.step);
	}
	return steps;
}

describe("the drawing of an attack", () => {
	describe.each(WEAPONS)("with a %s", (kind) => {
		it.each(FACINGS)("has a place for every hit of the chain facing %s", (facing) => {
			let steps = drawn({ right: weapon(kind) }, facing, (frame) => ({ right: frame % 4 < 2 }));
			expect(steps.size).toBeGreaterThan(0);
		});

		it.each(FACINGS)("has a place for a charged one facing %s", (facing) => {
			drawn({ right: weapon(kind) }, facing, (frame) => ({ right: frame < 130 }));
		});
	});

	it("goes past the third hit with the weapons whose chain is longer", () => {
		let steps = drawn({ right: weapon("dagger") }, "right", (frame) => ({ right: frame % 4 < 2 }));
		expect(steps).toContain(3);
	});

	it("shows both weapons when there is one in each hand", () => {
		let game = arena({ right: weapon("short-sword"), left: weapon("dagger", "left") });
		let hands = stanceFor(game, 0).held.map(({ hand }) => hand);
		expect(hands).toHaveLength(2);
		expect(new Set(hands)).toEqual(new Set(["right", "left"]));
	});
});

describe("the last hit of a chain", () => {
	/** Every place of the right hand's weapon through the last hit of a chain, facing right. */
	function finisher(kind: WeaponKind): { turn: number; x: number; y: number }[] {
		let game = arena({ right: weapon(kind) });
		game.hero.facing = "right";
		let places: { turn: number; x: number; y: number }[] = [];
		for (let frame = 0; frame < 240; frame++) {
			game.hero.stamina = 100;
			game.step({ ...NO_CONTROLS, right: frame % 4 < 2 });
			let { action } = game.hero;
			let isLast = action.kind === "swing" && isFinisher(action.weapon, action.step);
			if (isLast) places.push(stanceFor(game, frame * FIXED_STEP).held[0]!);
			else if (places.length > 0) break;
		}
		return places;
	}

	it.each(["long-sword", "scepter", "staff", "heavy-sword", "hammer"] as const)(
		"takes a %s back before the blow, and never lets it jump",
		(kind) => {
			let places = finisher(kind);
			let turns = places.map(({ turn }) => turn);
			expect(turns.indexOf(Math.min(...turns))).toBeGreaterThan(0);
			expect(turns.indexOf(Math.min(...turns))).toBeLessThan(turns.length / 2);
			for (let index = 1; index < places.length; index++) {
				expect(Math.abs(turns[index]! - turns[index - 1]!)).toBeLessThan(0.75);
			}
		},
	);
});

describe("the hands", () => {
	it("strike with the weapon each one holds, a single one included", () => {
		for (let hand of ["right", "left"] as const) {
			let game = arena({ right: null, left: null, [hand]: weapon("long-sword", hand) });
			expect(stanceFor(game, 0).held.map((one) => one.hand)).toEqual([hand]);
			game.step({ ...NO_CONTROLS, [hand]: true });
			game.step(NO_CONTROLS);
			expect(game.hero.action).toMatchObject({ kind: "swing", hand });
			expect(stanceFor(game, 0).held.map((one) => one.hand)).toEqual([hand]);
		}
	});

	it("hold a shield on opposite sides", () => {
		for (let guard of [null, 0.2]) {
			for (let [facing, opposite] of [
				["down", "down"],
				["up", "up"],
				["right", "left"],
				["left", "right"],
			] as const) {
				let hero = { action: { kind: "free" }, guard } as const;
				let stance = { pose: "walk", frame: 0 } as const;
				let left = shieldPlace({ ...hero, facing }, stance, "left")!;
				let right = shieldPlace({ ...hero, facing: opposite }, stance, "right")!;
				expect(right.x).toBeCloseTo(-left.x);
				expect([right.y, right.isFront]).toEqual([left.y, left.isFront]);
			}
		}
	});
});

describe("the charge of an attack", () => {
	it("is measured with the time each weapon takes", () => {
		let charged = (["dagger", "hammer"] as const).map((kind) => {
			let game = arena({ right: weapon(kind) });
			hold(game, { right: true }, 0.75);
			let { action } = game.hero;
			return action.kind === "charge" ? chargeOf(game.hero, action) : null;
		});
		expect(charged[0]).toBeGreaterThan(charged[1]!);
	});
});
