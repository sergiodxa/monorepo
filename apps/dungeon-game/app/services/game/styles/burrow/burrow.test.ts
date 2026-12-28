/**
 * What only the burrow does, played through the steps of the game: ground that gives way, rats that run and snares that
 * catch other foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { RoomWorld } from "../../world/types";
import type { Patches } from "../crypt/patches";

import { createFight, run, wound } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { isCovered } from "../../foes/state";

import { PANIC } from "./rat";
import { laySoftGround, middleOf, SOFT_GROUND, tileUnder } from "./soft-ground";

/** A room whose whole floor is soft, with the character on it and nobody else unless it is said. */
function softFight(...foes: Parameters<typeof createFight>[0]): { game: Game; laid: Patches } {
	let game = createFight(foes, { at: { x: 168, y: 120 } });
	let laid: Patches = { rows: game.room.tiles.map((row) => "x".repeat(row.length)) };
	game.room.world = {
		style: "burrow",
		detail: { style: "burrow", laid, spent: [] },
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

describe("the soft ground", () => {
	test("gives way under whoever stays, and is a hole from then on", () => {
		let { game, laid } = softFight();
		let tile = tileUnder(laid, game.hero);
		run(game, SOFT_GROUND.holds - 0.1);
		expect(game.room.world!.detail!.spent).toEqual([]);
		run(game, 0.2);
		expect(game.room.world!.detail!.spent).toEqual([tile]);
		expect(middleOf(laid, tile)).toEqual({ x: 168, y: 120 });
		run(game, SOFT_GROUND.falls + 0.1);
		expect(game.hero.slowed).toBeGreaterThan(0);
		let after = game.hero.wounds;
		run(game, 3);
		expect(game.hero.wounds).toBe(after);
	});

	test("holds whoever keeps walking", () => {
		let { game } = softFight();
		run(game, 0.8, { controls: { move: { x: -1, y: 0 } } });
		expect(game.room.world!.detail!.spent).toEqual([]);
	});

	test("hurts the foe that stands on it", () => {
		let { game } = softFight({ species: "guard", at: { x: 72, y: 72 } });
		let [guard] = game.room.foes as [Foe];
		game.hero.x = 260;
		run(game, SOFT_GROUND.holds + SOFT_GROUND.falls + 0.2);
		expect(guard.slowed).toBeGreaterThan(0);
	});

	test("lies the same for the same room", () => {
		let ground = Array.from({ length: 14 }, () => ".".repeat(20));
		let lay = () => laySoftGround({ free: ground, ground } as never, createRandom(4));
		expect(lay()).toEqual(lay());
	});
});

test("the rats left run off for a moment when one falls", () => {
	let game = createFight(["rat", "rat"], { awake: true });
	let [one, other] = game.room.foes as [Foe, Foe];
	wound(game, one);
	expect(mindOf(other).afraid).toMatchObject({ left: PANIC.lasts });
	run(game, PANIC.lasts + 0.1);
	expect(mindOf(other).afraid).toBeNull();
});

test("the rats stay while a giant one stands beside them", () => {
	let game = createFight(
		[
			{ species: "rat", at: { x: 160, y: 80 } },
			{ species: "rat", at: { x: 180, y: 80 } },
			{ species: "giant-rat", at: { x: 200, y: 80 } },
		],
		{ awake: true },
	);
	let [one, other] = game.room.foes as [Foe, Foe];
	wound(game, one);
	expect(mindOf(other).afraid).toBeNull();
});

test("a blow that passes beside a rat reaches it, and one beside a larger foe does not", () => {
	let near = ({ x }: Vector) => x <= 100;
	let [rat, zombie] = createFight([
		{ species: "rat", at: { x: 106, y: 80 } },
		{ species: "zombie", at: { x: 106, y: 80 } },
	]).room.foes as [Foe, Foe];
	expect(isCovered(rat, near)).toBe(true);
	expect(isCovered(zombie, near)).toBe(false);
});

test("a snare of a kobold stays on the floor and slows another foe", () => {
	let game = createFight(
		[
			{ species: "kobold", at: { x: 160, y: 70 } },
			{ species: "zombie", at: { x: 60, y: 70 } },
		],
		{ awake: true },
	);
	let [kobold, zombie] = game.room.foes as [Foe, Foe];
	mindOf(kobold).hidden = false;
	let snares = () => mindOf(kobold).marks.filter(({ lands, time }) => time > lands);
	run(game, 20, { until: () => snares().length > 0 });
	let [snare] = snares();
	Object.assign(zombie, { x: snare!.x, y: snare!.y });
	run(game, 0.1);
	expect(zombie.slowed).toBeGreaterThan(0);
});
