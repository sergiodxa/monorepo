/**
 * The lesson each of the later wanderers teaches, played through the game's steps: whoever learns it is
 * safe, and finds the moment to strike back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { FIXED_STEP } from "../balance";

import type { WandererSpecies } from "./wanderers";

import { mindOf } from "./mind";
import { begin } from "./perform";
import { moveOf } from "./state";

/** A fight where a wanderer begins one of its attacks on a character who stands somewhere. */
function facing(species: WandererSpecies, move: string, at: Vector): Game {
	let game = createFight([{ species, at: { x: 160, y: 90 } }], { awake: true, at });
	let foe = firstFoe(game);
	mindOf(foe).hidden = false;
	begin(game, foe, moveOf(game, foe, move));
	return game;
}

/** Whether something has reached the character. */
function isHit({ hero }: Game): boolean {
	return hero.wounds > 0 || hero.armor.condition < 1;
}

/** The names of the attacks a foe signals until it stops to rest for a second or more. */
function signalsOf(game: Game): string[] {
	let foe = firstFoe(game);
	let seen: string[] = [];
	for (let step = 0; step < 60 * 12; step++) {
		let { action } = foe;
		if (action.kind === "windup" && action.time <= FIXED_STEP) seen.push(action.move ?? "");
		if (action.kind === "rest" && action.length >= 1) break;
		game.hero.wounds = -100;
		run(game, FIXED_STEP);
	}
	return [...new Set(seen)];
}

test("the geode mole goes under three times before it rests", () => {
	let game = facing("geode-mole", "burrow", { x: 160, y: 150 });
	expect(signalsOf(game)).toEqual(["burrow", "burrow-2", "burrow-3"]);
	expect(firstFoe(game).action.kind).toBe("rest");
});

describe("the prism heron", () => {
	test("sends its light along lanes that hit whoever stands in one", () => {
		let game = facing("prism-heron", "beams", { x: 160, y: 165 });
		run(game, 2.2, { until: () => isHit(game) });
		expect(isHit(game)).toBe(true);
	});

	test("leaves room between two lanes", () => {
		let game = facing("prism-heron", "beams", { x: 160, y: 165 });
		let foe = firstFoe(game);
		run(game, 0.8);
		let angle = Math.PI / 2 + 0.21;
		Object.assign(game.hero, {
			x: foe.x + Math.cos(angle) * 85,
			y: foe.y + Math.sin(angle) * 85,
		});
		let shots = 0;
		for (let step = 0; step < 90; step++) {
			run(game, FIXED_STEP);
			shots = Math.max(shots, game.arrows.length);
		}
		expect(shots).toBeGreaterThanOrEqual(5);
		expect(isHit(game)).toBe(false);
	});
});

describe("the hours of the dial tortoise", () => {
	test("fall on whoever stands still", () => {
		let game = facing("dial-tortoise", "hours", { x: 160, y: 165 });
		run(game, 3, { until: () => isHit(game) });
		expect(isHit(game)).toBe(true);
	});

	test("fall behind whoever keeps walking, while it is open", () => {
		let game = facing("dial-tortoise", "hours", { x: 60, y: 165 });
		run(game, 0.5);
		run(game, 2.2, { controls: { move: { x: 1, y: 0 } } });
		expect(isHit(game)).toBe(false);
		expect(firstFoe(game).action.kind).toBe("rest");
	});
});

test("the marble dancer holds the last of its three steps back", () => {
	let game = facing("marble-dancer", "dance-1", { x: 160, y: 116 });
	let foe = firstFoe(game);
	let [first, second, last] = ["dance-1", "dance-2", "dance-3"].map((id) => moveOf(game, foe, id));
	expect(signalsOf(game)).toEqual(["dance-1", "dance-2", "dance-3"]);
	expect(second!.windup).toBeLessThan(first!.windup);
	expect(last!.windup).toBeGreaterThan(second!.windup * 2);
});

test("the hollow shepherd brings its flock twice at most", () => {
	let game = facing("hollow-shepherd", "flock", { x: 160, y: 165 });
	let shepherd = firstFoe(game);
	let bats = 0;
	for (let step = 0; step < 60 * 40; step++) {
		game.hero.wounds = -100;
		run(game, FIXED_STEP);
		bats += game.room.foes.filter(({ species }) => species === "bat").length;
		game.room.foes = [shepherd];
	}
	expect(bats).toBe(4);
});
