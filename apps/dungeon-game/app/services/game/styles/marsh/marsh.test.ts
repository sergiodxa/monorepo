/**
 * The Mushroom Marsh: where its puffballs grow, what sets them off and who their spores reach, and how each of its
 * three monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Vector } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { laidIn } from "../style";

import { SPORES } from "./burst-cap";
import { PUFFS } from "./puffs";
import { MARSH } from "./style";

/** Grows puffballs in the room of a fight, and answers the numbers of those that burst. */
function withPuffs(game: Game, things: Vector[]): number[] {
	let spent: number[] = [];
	game.room.world = {
		style: "marsh",
		detail: { style: "marsh", laid: { things }, spent },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return spent;
}

/** The first floor a seed dresses as the marsh. */
function floorOf(seed: number): number {
	let world = newWorld({ seed, run: "a" });
	for (let floor = 1; floor <= 75; floor++)
		if (stratumOf(seed, floor, world).style === "marsh") return floor;
	throw new Error("Every seed has its marsh");
}

describe("the puffballs", () => {
	test("grow in groups over free floor, away from whatever is used", () => {
		let grown = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let world = newWorld({ seed, run: "a" });
			let floor = floorOf(seed) + 1;
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let puffs = laidIn(room, MARSH);
				if (puffs === null) continue;
				grown++;
				expect(new Set(puffs.things.map(({ x, y }) => `${x},${y}`)).size).toBe(puffs.things.length);
				for (let { x, y } of puffs.things) {
					expect(room.tiles[Math.floor(y / TILE)]![Math.floor(x / TILE)]).toBe(".");
					for (let used of [...room.fixtures, ...room.world!.fixtures])
						expect(Math.hypot(used.x - x, used.y - y)).toBeGreaterThan(TILE);
				}
			}
		}
		expect(grown).toBeGreaterThan(20);
	});

	test("burst once under a foot, with time to step away", () => {
		let game = createFight([]);
		let spent = withPuffs(game, [{ x: 160, y: 165 }]);
		run(game, 0.1);
		expect(spent).toEqual([0]);
		expect(game.room.bursts).toHaveLength(1);
		let kinds = run(game, PUFFS.step + 0.2, { controls: { move: { x: 1, y: 0 } } });
		expect(kinds).toContain("slam");
		expect(kinds).not.toContain("wounded");
		run(game, 1);
		expect(game.room.bursts).toHaveLength(0);
	});

	test("reach whoever stays, and say what it was", () => {
		let game = createFight([]);
		withPuffs(game, [{ x: 160, y: 165 }]);
		let kinds = run(game, PUFFS.step + 0.3);
		expect(kinds.some((kind) => kind === "wounded" || kind === "stopped")).toBe(true);
		if (game.hero.wounds > 0) expect(game.lastBlow).toEqual({ by: "trap", trap: "marsh" });
	});

	test("one sets off the next, and the foes around breathe it too", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 108 } }]);
		firstFoe(game).moves = [];
		let spent = withPuffs(game, [
			{ x: 160, y: 148 },
			{ x: 160, y: 122 },
		]);
		game.hero.facing = "up";
		run(game, 0.5, { controls: { right: true }, until: () => spent.length > 0 });
		expect(spent).toEqual([0]);
		let foe = firstFoe(game);
		let isReached = () => foe.poisoned > 0 || game.room.foes.length === 0;
		run(game, 1.5, { until: isReached });
		expect(spent).toEqual([0, 1]);
		expect(isReached()).toBe(true);
	});

	test("a foe that lives there walks around them until it is thrown", () => {
		let game = createFight([{ species: "skeleton", at: { x: 80, y: 90 } }]);
		game.hero.x = 280;
		let foe = firstFoe(game);
		foe.moves = [];
		let spent = withPuffs(game, [{ x: 80, y: 90 }]);
		run(game, 0.1);
		expect(spent).toEqual([]);
		foe.action = { kind: "stagger", time: 0, length: 0.3, push: { x: 0, y: 0 } };
		run(game, 0.05);
		expect(spent).toEqual([0]);
	});
});

describe("its monsters", () => {
	test("the burstcap bursts by itself after its signal, and is gone", () => {
		let game = createFight([{ species: "burst-cap", at: { x: 160, y: 120 } }], { awake: true });
		run(game, 4, { until: () => firstFoe(game).action.kind === "windup" });
		expect(run(game, 1.4)).toContain("slam");
		expect(game.room.foes).toHaveLength(0);
	});

	test("the spores of a beaten burstcap catch the foes beside it", () => {
		let game = createFight([
			{ species: "burst-cap", at: { x: 160, y: 80 } },
			{ species: "skeleton", at: { x: 175, y: 80 } },
		]);
		let [cap, other] = game.room.foes;
		other!.moves = [];
		wound(game, cap!);
		expect(game.room.bursts).toHaveLength(1);
		let kinds = run(game, SPORES.falls + 0.2);
		expect(kinds.some((kind) => ["hit", "fell", "blocked"].includes(kind))).toBe(true);
		expect(game.hero.wounds).toBe(0);
	});

	test("the toad pulls with its tongue and jumps after it", () => {
		let game = createFight([{ species: "toad", at: { x: 160, y: 90 } }], { awake: true });
		let foe = firstFoe(game);
		let moves: string[] = [];
		let closest = Infinity;
		run(game, 6, {
			until: () => {
				if ("move" in foe.action && foe.action.move !== moves.at(-1)) moves.push(foe.action.move!);
				closest = Math.min(closest, game.hero.y);
				return moves.includes("toad-hop");
			},
		});
		expect(moves).toEqual(["toad-tongue", "toad-hop"]);
		expect(closest).toBeLessThan(155);
	});

	test("the marsh witch has burstcaps sprout around her", () => {
		let game = createFight(
			[
				{ species: "marsh-witch", at: { x: 120, y: 66 } },
				{ species: "treant", at: { x: 160, y: 66 } },
			],
			{ awake: true },
		);
		run(game, 6, { until: () => game.room.foes.length > 2 });
		expect(game.room.foes.some(({ species }) => species === "burst-cap")).toBe(true);
	});

	test("the marsh witch keeps her cauldron for when somebody needs it", () => {
		let game = createFight(
			[
				{ species: "marsh-witch", at: { x: 120, y: 66 } },
				{ species: "skeleton", at: { x: 160, y: 66 }, strong: true },
			],
			{ awake: true },
		);
		let [witch, other] = game.room.foes;
		mindOf(witch!).calls = Infinity;
		other!.moves = [];
		let brewed = () => "move" in witch!.action && witch!.action.move === "witch-brew";
		game.hero.y = 170;
		run(game, 8, { until: brewed });
		expect(brewed()).toBe(false);
		expect(other!.life).toBeGreaterThan(1);
		other!.life = 1;
		run(game, 12, { until: () => other!.life > 1 });
		expect(other!.life).toBeGreaterThan(1);
	});
});
