/**
 * The Abandoned Mine: where its rails go, what its cart does to whoever stands on them, and how each of its three
 * monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { RoomWorld } from "../../world/types";
import type { Laying } from "../style";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { floorWearing } from "../../../../test/styled-floors";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { SPECIES } from "../../types";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { laidIn } from "../style";

import type { Rails } from "./rails";

import { CART, cartAt, layRails } from "./rails";
import { MINE } from "./style";
import { HEALING } from "./troll";

/** The rails every fight of these tests has: along the row the character stands on. */
const RAILS: Rails = { along: "x", line: 9, from: 1, to: 18, isBack: false };

/** Puts the rails in the room of a fight. */
function withRails(game: Game): Game {
	let ground = game.room.tiles.map((row) => ".".repeat(row.length));
	let world: RoomWorld = {
		style: "mine",
		detail: { style: "mine", laid: RAILS, spent: [] },
		rules: [],
		ground,
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	game.room.world = world;
	Object.assign(game.hero, { x: 160, y: 9.5 * TILE + 3 });
	return game;
}

describe("the rails", () => {
	test("go from wall to wall over free floor, away from the doors and whatever is used", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let floor = floorWearing("mine", seed) + 1;
			let world = newWorld({ seed, run: "a" });
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let rails = laidIn(room, MINE);
				if (rails === null) continue;
				laid++;
				for (let tile = rails.from; tile <= rails.to; tile++) {
					let [x, y] = rails.along === "x" ? [tile, rails.line] : [rails.line, tile];
					expect(room.tiles[y]![x]).toBe(".");
					let at = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE };
					for (let used of [...room.fixtures, ...room.world!.fixtures])
						expect(Math.hypot(used.x - at.x, used.y - at.y)).toBeGreaterThan(24);
				}
				expect(["combat", "hazard", "nest", "quiet", "champion", "stairs"]).toContain(
					room.world!.kind,
				);
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("are left out of a room with no line free from wall to wall", () => {
		let tiles = ["####", "#..#", "####"];
		let room = { tiles, free: tiles.map((row) => row.replaceAll("#", "x")) };
		for (let seed = 1; seed < 9; seed++)
			expect(layRails(room as unknown as Laying, createRandom(seed))).toBeNull();
	});
});

describe("the cart", () => {
	test("rings before each pass, and comes from one side and then the other", () => {
		expect(cartAt(RAILS, 0)).toEqual({ kind: "away" });
		expect(cartAt(RAILS, CART.first - 0.1)).toMatchObject({ kind: "coming", way: 1 });
		expect(cartAt(RAILS, CART.first + 0.5)).toMatchObject({ kind: "running", way: 1 });
		expect(cartAt(RAILS, CART.first + CART.every + 0.5)).toMatchObject({ way: -1 });
	});

	test("wounds whoever stays on the rail, once, and says what it was", () => {
		let game = withRails(createFight([]));
		run(game, CART.first - 0.1);
		expect(game.hero.wounds).toBe(0);
		let kinds = run(game, 2);
		expect(kinds.filter((kind) => kind === "wounded" || kind === "stopped")).toHaveLength(1);
		if (game.hero.wounds > 0) expect(game.lastBlow).toEqual({ by: "trap", trap: "mine" });
	});

	test("passes by whoever stands off it", () => {
		let game = withRails(createFight([]));
		game.hero.y += 30;
		expect(run(game, CART.first + 2)).not.toContain("wounded");
	});

	test("runs over a foe as well", () => {
		let game = withRails(createFight([{ species: "skeleton", at: { x: 100, y: 9.5 * TILE + 3 } }]));
		game.hero.y = 60;
		game.hero.x = 280;
		firstFoe(game).moves = [];
		let kinds = run(game, CART.first + 2, { until: () => game.room.foes.length === 0 });
		expect(kinds.some((kind) => kind === "hit" || kind === "fell" || kind === "stopped")).toBe(
			true,
		);
	});
});

describe("its monsters", () => {
	test("the ghost miner comes out of the wall, swings once and goes back", () => {
		let game = createFight([{ species: "ghost-miner", at: { x: 60, y: 140 } }], {
			at: { x: 36, y: 140 },
		});
		let foe = firstFoe(game);
		run(game, 1, { until: () => mindOf(foe).marks.length > 0 });
		expect(mindOf(foe).marks[0]).toMatchObject({ isWay: true, hugs: true });
		expect(run(game, 2, { until: () => !mindOf(foe).hidden })).toContain("emerged");
		run(game, 1, { until: () => foe.action.kind === "act" });
		expect(foe.action).toMatchObject({ move: "pick" });
		run(game, 6, { until: () => mindOf(foe).hidden });
		expect(mindOf(foe).hidden).toBe(true);
	});

	test("the rock worm cannot be hit under the floor, and lies out in the open after it comes up", () => {
		let game = createFight([{ species: "rock-worm", at: { x: 160, y: 70 } }], { awake: true });
		let foe = firstFoe(game);
		run(game, 2, { until: () => mindOf(foe).hidden });
		game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 } });
		expect(game.room.foes).toHaveLength(1);
		run(game, 3, { until: () => !mindOf(foe).hidden });
		expect(foe.action).toMatchObject({ kind: "rest" });
		game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 } });
		expect(game.room.foes).toHaveLength(0);
	});

	test("the muki's charge can be hit back at him", () => {
		let game = createFight([{ species: "muki", at: { x: 160, y: 80 } }], { awake: true });
		run(game, 4, { until: () => (game.room.throws?.[0]?.time ?? 0) > 0.72 });
		run(game, 0.4, { controls: { right: true }, until: () => game.room.throws![0]!.turned });
		run(game, 2, { until: () => game.room.foes.length === 0 });
		expect(game.room.foes).toHaveLength(0);
		expect(game.hero.wounds).toBe(0);
	});

	test("the orc opens the way for its chop with a push", () => {
		let game = createFight([{ species: "orc", at: { x: 160, y: 100 } }], { awake: true });
		let orc = firstFoe(game);
		let moves: string[] = [];
		run(game, 5, {
			until: () => {
				if (orc.action.kind === "windup") moves.push(orc.action.move ?? "");
				return moves.at(-1) === "chop";
			},
		});
		expect([...new Set(moves)]).toEqual(["shove", "chop"]);
	});

	test("the troll closes its wounds when nobody hits it, unless it burns", () => {
		function healed(burning: number): number {
			let game = createFight([{ species: "troll", at: { x: 40, y: 40 } }]);
			let troll = firstFoe(game);
			troll.life = 1;
			run(game, HEALING.after + 2, {
				until: () => {
					if (burning > 0) troll.burning = burning;
					return false;
				},
			});
			return troll.life;
		}
		expect(healed(0)).toBeGreaterThan(1.2);
		expect(healed(1)).toBeLessThanOrEqual(1);
	});

	test("have names no other species has", () => {
		expect(new Set(SPECIES).size).toBe(SPECIES.length);
	});
});
