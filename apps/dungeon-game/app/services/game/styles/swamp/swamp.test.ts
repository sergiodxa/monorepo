/**
 * What only the Swamp does, played through the steps of the game: gas that drifts and bursts, a tail for whoever goes
 * behind, swimmers, ink that stays on the floor and a shell with its water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { hasShield } from "../../foes/state";

import type { Vents } from "./bubbles";

import { bubbleAt, BUBBLES, hitBubbles } from "./bubbles";
import { INK } from "./octopus";

/** A room of the swamp, dry or under water, with one hole whose first bubble comes out at once and drifts right. */
function inSwamp(
	fighters: Parameters<typeof createFight>[0],
	{ at, ground = "." }: { at: { x: number; y: number }; ground?: "." | "~" },
	awake = true,
): { game: Game; laid: Vents } {
	let game = createFight(fighters, { at, awake });
	let laid: Vents = { things: [{ x: 120, y: 120, way: { x: 1, y: 0 }, waits: 0 }] };
	game.room.world = {
		style: "swamp",
		detail: { style: "swamp", laid, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ground.repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return { game, laid };
}

/** Whether something reached somebody among what a stretch of a fight told, through the armor or not. */
function isReached(kinds: ReadonlyArray<string>): boolean {
	return ["blocked", "stopped", "wounded", "broken"].some((kind) => kinds.includes(kind));
}

describe("a bubble", () => {
	test("drifts, trembles and bursts with poison on whoever is near", () => {
		let { game, laid } = inSwamp([], { at: { x: 160, y: 124 } });
		let before = run(game, BUBBLES.lives - 0.1);
		expect(bubbleAt(laid, 0, game.clock)!.x).toBeGreaterThan(150);
		expect(isReached(before)).toBe(false);
		expect(isReached(run(game, 0.3))).toBe(true);
		expect(game.hero.poisoned).toBeGreaterThan(0);
	});

	test("reaches nobody who stepped away while it trembled", () => {
		let { game } = inSwamp([], { at: { x: 160, y: 124 } });
		run(game, BUBBLES.lives - BUBBLES.trembles);
		let kinds = run(game, 1.4, { controls: { move: { x: 0, y: 1 } } });
		expect(isReached(kinds)).toBe(false);
	});

	test("hurts the foes too", () => {
		let { game } = inSwamp([{ species: "octopus", at: { x: 160, y: 118 } }], {
			at: { x: 40, y: 170 },
		});
		let foe = firstFoe(game);
		run(game, BUBBLES.lives + 0.3, {
			until: () => {
				Object.assign(foe, { x: 160, y: 118 });
				return false;
			},
		});
		expect(foe.life).toBeLessThan(createFight(["octopus"]).room.foes[0]!.life);
	});

	test("bursts early when something hits it", () => {
		let { game, laid } = inSwamp([], { at: { x: 40, y: 170 } });
		run(game, 1.5);
		hitBubbles(laid, game.clock, () => true);
		expect(bubbleAt(laid, 0, game.clock)!.left).toBeCloseTo(BUBBLES.hit);
		run(game, BUBBLES.hit + 0.1);
		expect(bubbleAt(laid, 0, game.clock)).toBeNull();
	});
});

test("a lizardman that rests answers whoever is behind it with its tail", () => {
	let game = createFight([{ species: "lizardman", at: { x: 160, y: 110 } }], { awake: true });
	let foe = firstFoe(game);
	run(game, 10, {
		until: () => {
			game.hero.safe = 1;
			return foe.action.kind === "rest";
		},
	});
	Object.assign(foe, { facing: "up" });
	Object.assign(game.hero, { x: foe.x, y: foe.y + 24 });
	run(game, 0.3, { until: () => foe.action.kind === "windup" });
	expect(foe.action).toMatchObject({ kind: "windup", move: "lizardman-tail" });
});

test("a fishman goes faster in the water than out of it", () => {
	let [wet, dry] = (["~", "."] as const).map((ground) => {
		let { game } = inSwamp([{ species: "fishman", at: { x: 60, y: 60 } }], {
			at: { x: 250, y: 170 },
			ground,
		});
		let foe = firstFoe(game);
		let gone = 0;
		let last = { x: foe.x, y: foe.y };
		run(game, 0.8, {
			until: () => {
				gone += Math.hypot(foe.x - last.x, foe.y - last.y);
				last = { x: foe.x, y: foe.y };
				return false;
			},
		});
		return gone;
	});
	expect(wet!).toBeGreaterThan(dry! * 1.3);
});

test("an octopus leaves a pool of ink that slows whoever steps in it and dries", () => {
	let { game } = inSwamp([{ species: "octopus", at: { x: 160, y: 70 } }], {
		at: { x: 160, y: 165 },
	});
	let pools = () => (game.room.leavings ?? []).filter(({ kind }) => kind === "ink");
	run(game, 8, { until: () => pools().length > 0 });
	let [pool] = pools();
	expect(pool!.radius).toBe(INK.radius);
	game.room.foes = [];
	Object.assign(game.hero, { x: pool!.x, y: pool!.y });
	let start = game.hero.x;
	run(game, 0.3, { controls: { move: { x: 1, y: 0 } } });
	let slow = game.hero.x - start;
	run(game, INK.lasts);
	expect(pools()).toEqual([]);
	Object.assign(game.hero, { x: pool!.x, y: pool!.y });
	run(game, 0.3, { controls: { move: { x: 1, y: 0 } } });
	expect(game.hero.x - pool!.x).toBeGreaterThan(slow);
});

describe("a kappa", () => {
	/** A kappa whose shell has just broken, on dry floor with some water in a corner, or none. */
	function spilt(hasWater: boolean): { game: Game; kappa: Foe } {
		let { game } = inSwamp([{ species: "kappa", at: { x: 200, y: 110 } }], {
			at: { x: 40, y: 170 },
		});
		let kappa = firstFoe(game);
		if (hasWater) {
			let { world } = game.room;
			let ground = game.room.tiles.map((row, line) =>
				line === 4 ? `${".".repeat(14)}~~${".".repeat(row.length - 16)}` : ".".repeat(row.length),
			);
			Object.assign(world!, { ground });
		}
		kappa.shield = 0;
		return { game, kappa };
	}

	test("goes for more water once its shell breaks, and has it whole again", () => {
		let { game, kappa } = spilt(true);
		run(game, 20, { until: () => hasShield(kappa) });
		expect(hasShield(kappa)).toBe(true);
	});

	test("stays weak in a dry room", () => {
		let { game, kappa } = spilt(false);
		run(game, 8);
		expect(hasShield(kappa)).toBe(false);
		wound(game, kappa);
		expect(game.room.foes).toEqual([]);
	});
});

test("an olive slime waits in the mud until somebody comes near", () => {
	let game = createFight([{ species: "olive-slime", at: { x: 60, y: 60 } }], {
		at: { x: 270, y: 180 },
	});
	let slime = firstFoe(game);
	run(game, 2);
	expect(slime.mind?.hidden).toBe(true);
	Object.assign(game.hero, { x: 80, y: 70 });
	run(game, 2, { until: () => slime.mind?.hidden === false });
	expect(slime.mind?.hidden).toBe(false);
});
