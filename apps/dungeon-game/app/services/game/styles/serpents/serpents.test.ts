/**
 * What only the Temple of Serpents does, played through the steps of the game: heads that warn before they spit, a coil that
 * squeezes, and looks that only reach whoever returns them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { isHolding } from "../../foes/grip";

import type { StoneHeads } from "./stone-heads";

import { GAZE, stoneOf } from "./gaze";
import { COIL } from "./lamia";
import { lightOf, STONE_HEADS } from "./stone-heads";

/** A room of the temple with one head on its left wall. */
function inTemple(
	fighters: Parameters<typeof createFight>[0],
	at: { x: number; y: number },
): { game: Game; laid: StoneHeads } {
	let game = createFight(fighters, { at, awake: true });
	let laid: StoneHeads = { things: [{ x: 16, y: 136, towards: 1, waits: STONE_HEADS.warns }] };
	game.room.world = {
		style: "serpents",
		detail: { style: "serpents", laid, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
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

describe("a head of stone", () => {
	test("lights its eyes before it spits along its row", () => {
		let { game, laid } = inTemple([{ species: "basilisk", at: { x: 280, y: 40 } }], {
			x: 90,
			y: 136,
		});
		let foe = firstFoe(game);
		let still = () => {
			Object.assign(foe, { x: 280, y: 40, action: { kind: "rest", time: 0, length: 9 } });
			return false;
		};
		run(game, 0.5, { until: still });
		expect(lightOf(laid, 0, game.clock)).toBeGreaterThan(0.3);
		expect(game.arrows).toEqual([]);
		let kinds = run(game, 1.3, { until: still });
		expect(isReached(kinds)).toBe(true);
	});

	test("sleeps while there is nobody to fight", () => {
		let { game, laid } = inTemple([], { x: 90, y: 136 });
		expect(isReached(run(game, STONE_HEADS.every * 2))).toBe(false);
		expect(lightOf(laid, 0, game.clock)).toBeNull();
	});

	test("hurts a foe in its row", () => {
		let { game } = inTemple([{ species: "octopus", at: { x: 90, y: 138 } }], { x: 280, y: 40 });
		let foe = firstFoe(game);
		let { life } = foe;
		run(game, 2, {
			until: () => {
				Object.assign(foe, { x: 90, y: 138 });
				return false;
			},
		});
		expect(foe.life).toBeLessThan(life);
	});
});

describe("the coil of a lamia", () => {
	/** A lamia that has just caught the character. */
	function caught(): { game: Game; lamia: Foe } {
		let game = createFight([{ species: "lamia", at: { x: 160, y: 110 } }], { awake: true });
		let lamia = firstFoe(game);
		run(game, 30, {
			until: () => {
				if (!isHolding(lamia)) game.hero.wounds = 0;
				return isHolding(lamia);
			},
		});
		return { game, lamia };
	}

	test("squeezes whoever stays in it", () => {
		let { game, lamia } = caught();
		expect(isHolding(lamia)).toBe(true);
		expect(isReached(run(game, COIL.squeezes + 0.2))).toBe(true);
	});

	test("opens with a roll", () => {
		let { game, lamia } = caught();
		run(game, 0.6);
		run(game, 0.2, { controls: { move: { x: -1, y: 0 }, dodge: true } });
		expect(isHolding(lamia)).toBe(false);
	});

	test("opens with a hit, and on its own after a while", () => {
		let { game, lamia } = caught();
		game.strikeFoe(lamia, { power: 0.01, direction: { x: 0, y: -1 } });
		run(game, 0.1);
		expect(isHolding(lamia)).toBe(false);
		let other = caught();
		run(other.game, COIL.holds + 0.1);
		expect(isHolding(other.lamia)).toBe(false);
	});
});

describe.each(["gorgon", "basilisk"] as const)("the look of a %s", (species) => {
	/** One that is about to look, straight above a character who faces it or not. */
	function looking(facing: "up" | "down"): { game: Game; foe: Foe } {
		let game = createFight([{ species, at: { x: 160, y: 100 } }], { awake: true });
		let foe = firstFoe(game);
		run(game, 12, { until: () => foe.action.kind === "windup" });
		Object.assign(game.hero, { facing });
		return { game, foe };
	}

	test("turns to stone whoever looks back, and nothing hurts them meanwhile", () => {
		let { game } = looking("up");
		let kinds = run(game, 1.6, { until: () => stoneOf(game) !== null });
		expect(isReached(kinds)).toBe(true);
		expect(stoneOf(game)).not.toBeNull();
		expect(game.hero.safe).toBeGreaterThanOrEqual(GAZE.stone);
		run(game, GAZE.stone + 0.1);
		expect(stoneOf(game)).toBeNull();
	});

	test("does nothing to whoever looks away", () => {
		let { game, foe } = looking("down");
		let kinds = run(game, 2, { until: () => foe.action.kind === "rest" });
		expect(isReached(kinds)).toBe(false);
		expect(stoneOf(game)).toBeNull();
	});

	test("comes back at it from a raised shield", () => {
		let { game, foe } = looking("up");
		let kinds = run(game, 1.6, {
			controls: { left: true },
			until: () => (foe.mind?.stone ?? null) !== null,
		});
		expect(foe.mind?.stone).toMatchObject({ shards: 0 });
		expect(isReached(kinds)).toBe(false);
		wound(game, foe);
		expect(game.room.foes).toEqual([]);
	});
});

test("a striped slime spits venom from afar", () => {
	let game = createFight([{ species: "striped-slime", at: { x: 160, y: 80 } }], { awake: true });
	run(game, 10, { until: () => game.arrows.length > 0 });
	expect(game.arrows[0]).toMatchObject({ look: "venom", effects: { poison: 2.5 } });
});
