/**
 * The elementals that fight on their own, played through the steps of the game: what each does to the room and to the
 * character, and where they wait.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Arrow, FoeSpecies } from "../../types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { signalOf } from "../../foes/state";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";

import { bendAround } from "./draft";
import { elementalsOn } from "./groups";
import { ELEMENTALS_SPECIES } from "./species";
import { LAST_BLAZE } from "./wild-fire";
import { COLD } from "./wild-ice";

/** The elementals. */
const WILD: ReadonlySet<FoeSpecies> = new Set(ELEMENTALS_SPECIES);

/** An arrow of the character on its way up. */
function arrowAt(x: number, y: number): Arrow {
	return { x, y, velocity: { x: 0, y: -200 }, power: 1, returned: false };
}

describe("an elemental of fire", () => {
	test("bursts a moment after it falls, on whoever is near it, foes too", () => {
		let game = createFight(
			[
				{ species: "wild-fire", at: { x: 160, y: 110 } },
				{ species: "skeleton", at: { x: 175, y: 110 } },
			],
			{ at: { x: 160, y: 125 } },
		);
		wound(game, firstFoe(game));
		let other = firstFoe(game);
		run(game, LAST_BLAZE.lands - 0.1);
		let whole = game.hero.armor.condition;
		run(game, 0.3);
		expect(game.hero.armor.condition).toBeLessThan(whole);
		expect(game.room.foes[0] !== other || other.life < 1 || other.armor.condition < 1).toBe(true);
	});

	test("hurts nobody who walks away in time", () => {
		let game = createFight([{ species: "wild-fire", at: { x: 160, y: 110 } }], {
			at: { x: 160, y: 160 },
		});
		wound(game, firstFoe(game));
		let whole = game.hero.armor.condition;
		run(game, 1.5);
		expect(game.hero.armor.condition).toBe(whole);
		expect(game.hero.wounds).toBe(0);
	});
});

test("an elemental of ice slows the character only inside its cold", () => {
	let near = createFight([{ species: "wild-ice", at: { x: 160, y: 100 } }], {
		at: { x: 160, y: 100 + COLD.reach - 8 },
	});
	run(near, 0.1);
	expect(near.hero.slowed).toBeGreaterThan(0);
	let far = createFight([{ species: "wild-ice", at: { x: 60, y: 70 } }], {
		at: { x: 220, y: 160 },
	});
	run(far, 0.1);
	expect(far.hero.slowed).toBe(0);
});

describe("an elemental of air", () => {
	test("turns a shot aside once while it hovers, and none while it prepares an attack", () => {
		let game = createFight([{ species: "wild-air", at: { x: 160, y: 100 } }], { awake: true });
		let foe = firstFoe(game);
		let arrow = arrowAt(158, 115);
		bendAround(game, arrow);
		expect(Math.abs(arrow.velocity.x)).toBeGreaterThan(100);
		let turned = { ...arrow.velocity };
		bendAround(game, arrow);
		expect(arrow.velocity).toEqual(turned);

		foe.action = { kind: "rest", time: 0, length: 1 };
		let other = arrowAt(158, 115);
		bendAround(game, other);
		expect(other.velocity).toEqual({ x: 0, y: -200 });
	});

	test("is hit by a shot from afar while it has noticed nobody", () => {
		let game = createFight([{ species: "wild-air", at: { x: 160, y: 60 } }]);
		expect(firstFoe(game).action.kind).toBe("idle");
		let arrow = arrowAt(158, 75);
		bendAround(game, arrow);
		expect(arrow.velocity).toEqual({ x: 0, y: -200 });
	});

	test("draws the character in before it blows", () => {
		let game = createFight([{ species: "wild-air", at: { x: 160, y: 90 } }], {
			awake: true,
			at: { x: 160, y: 140 },
		});
		let foe = firstFoe(game);
		run(game, 5, { until: () => signalOf(foe) !== null });
		expect(foe.action).toMatchObject({ kind: "windup", move: "gale" });
		let before = game.hero.y - foe.y;
		run(game, 0.5);
		expect(game.hero.y - foe.y).toBeLessThan(before - 10);
	});
});

describe("the ones that go under the floor", () => {
	test.each([
		["wild-water", "undertow", "puddle"],
		["wild-shadow", "sink", "shade"],
	] as const)("a %s comes out of %s and leaves a %s", (species, move, kind) => {
		let game = createFight([{ species, at: { x: 60, y: 70 } }], {
			awake: true,
			at: { x: 180, y: 130 },
		});
		let foe = firstFoe(game);
		mindOf(foe).hidden = false;
		run(game, 8, {
			until: () => (foe.action.kind === "act" && foe.action.move === move) || false,
		});
		run(game, 4, { until: () => (game.room.leavings ?? []).some((one) => one.kind === kind) });
		expect((game.room.leavings ?? []).map((one) => one.kind)).toContain(kind);
	});
});

test("an elemental of light mends the ones beside it, and never alone", () => {
	let game = createFight(
		[
			{ species: "wild-light", at: { x: 100, y: 80 } },
			{ species: "wild-earth", at: { x: 160, y: 80 } },
		],
		{ awake: true, at: { x: 230, y: 160 } },
	);
	let hurt = game.room.foes[1]!;
	hurt.armor.condition = 0.2;
	let moves = new Set<string>();
	let light = firstFoe(game);
	run(game, 10, {
		until: () => {
			game.hero.wounds = 0;
			let { action } = light;
			if (action.kind === "windup") moves.add(action.move ?? "");
			return moves.has("mending");
		},
	});
	expect(moves).toContain("mending");

	let alone = createFight([{ species: "wild-light", at: { x: 100, y: 80 } }], { awake: true });
	run(alone, 12, {
		until: () => {
			alone.hero.wounds = 0;
			let { action } = firstFoe(alone);
			return action.kind === "windup" && action.move === "mending";
		},
	});
	expect(firstFoe(alone).action).not.toMatchObject({ move: "mending" });
});

describe("where they wait", () => {
	test("every one of them is in the Abyss, beside its opposite", () => {
		let met = elementalsOn({ id: "abyss", style: "caves" }).flatMap(({ species }) => species);
		expect([...met].sort()).toEqual([...ELEMENTALS_SPECIES].sort());
	});

	test("every one of them is on some floor of the five strata, and none on the first three of each", () => {
		let world = newWorld({ seed: 3, run: "a" });
		let met = new Set<FoeSpecies>();
		for (let floor = 1; floor <= 75; floor++) {
			let kinds = CAST.partiesOf(stratumOf(3, floor, world), floor).flatMap(
				({ species }) => species,
			);
			let found = kinds.filter((one) => WILD.has(one));
			if (floor % 15 >= 1 && floor % 15 <= 3) expect(found).toEqual([]);
			for (let one of found) met.add(one);
		}
		expect([...met].sort()).toEqual([...ELEMENTALS_SPECIES].sort());
	});

	test("a place without an element of its own has none", () => {
		expect(elementalsOn({ id: "caves", style: "burrow" })).toEqual([]);
	});
});
