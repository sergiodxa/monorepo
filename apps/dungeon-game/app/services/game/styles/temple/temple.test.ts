/**
 * The Sunken Temple: where its floodgate goes, how its water comes and leaves the floor as it was, what it does to
 * whoever stands in it, and how each of its three monsters fights.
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
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { groundAt, shockedWith } from "../../world/conditions";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { laidIn } from "../style";

import type { Basin } from "./basin";

import { FLOOD, floodAt, layBasin, wetTiles } from "./basin";
import { TEMPLE } from "./style";

/** A gate in the middle of the far wall of the room of the fights, over a basin eight tiles wide. */
const BASIN: Basin = {
	gate: { column: 9, row: 3 },
	tiles: [3, 4]
		.flatMap((row) =>
			[9, 10, 8, 11, 7, 12, 6, 13].map((column) => ({
				column,
				row,
				far: Math.max(9 - column, column - 10, 0) + row - 3,
			})),
		)
		.sort((one, other) => one.far - other.far),
};

/** The seconds from the moment the gate opens to the one its water covers the whole basin. */
const FILLS = (BASIN.tiles.at(-1)!.far + 1) / FLOOD.runs;

/** Puts the floodgate in the room of a fight. */
function withGate(game: Game): Game {
	game.room.world = {
		style: "temple",
		detail: { style: "temple", laid: BASIN, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 1,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return game;
}

/** The first floor a seed dresses as the temple. */
function floorOf(seed: number): number {
	let world = newWorld({ seed, run: "a" });
	for (let floor = 1; floor <= 75; floor++)
		if (stratumOf(seed, floor, world).style === "temple") return floor;
	throw new Error("Every seed has its temple");
}

describe("the floodgate", () => {
	test("is in the far wall, over free and dry floor joined to it", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let floor = floorOf(seed) + 1;
			let world = newWorld({ seed, run: "a" });
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let basin = laidIn(room, TEMPLE);
				if (basin === null) continue;
				laid++;
				let { gate, tiles } = basin;
				for (let column of [gate.column, gate.column + 1])
					expect(room.tiles[gate.row - 1]![column]).toBe("#");
				for (let { column, row } of tiles) {
					expect(room.tiles[row]![column]).toBe(".");
					expect(room.world!.ground[row]![column]).toBe(".");
					let at = { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
					for (let used of [...room.fixtures, ...room.world!.fixtures])
						expect(Math.hypot(used.x - at.x, used.y - at.y)).toBeGreaterThan(24);
				}
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("is left out of a room without floor enough under its wall", () => {
		let tiles = ["#######", "#######", "#######", "#.....#", "#######"];
		let room = { tiles, free: tiles.map((row) => row.replaceAll("#", "x")), ground: tiles };
		for (let seed = 1; seed < 9; seed++)
			expect(layBasin(room as unknown as Laying, createRandom(seed))).toBeNull();
	});

	test("warns, fills from the gate outwards, stays and drains", () => {
		let wetAt = (time: number) => wetTiles(BASIN, floodAt(BASIN, time));
		expect(floodAt(BASIN, 0)).toEqual({ kind: "dry" });
		expect(floodAt(BASIN, FLOOD.first - 0.1)).toMatchObject({ kind: "coming" });
		expect(wetAt(FLOOD.first - 0.1)).toBe(0);
		expect(wetAt(FLOOD.first + 0.2)).toBeGreaterThan(0);
		expect(wetAt(FLOOD.first + 0.2)).toBeLessThan(BASIN.tiles.length);
		expect(wetAt(FLOOD.first + FILLS + 0.1)).toBe(BASIN.tiles.length);
		let drains = FLOOD.first + FILLS + FLOOD.stays;
		expect(floodAt(BASIN, drains + 0.2)).toMatchObject({ kind: "draining" });
		expect(floodAt(BASIN, drains + FILLS + 0.1)).toEqual({ kind: "dry" });
		expect(wetAt(FLOOD.first + FLOOD.every + FILLS + 0.1)).toBe(BASIN.tiles.length);
	});
});

describe("its water", () => {
	test("slows and carries lightning while it lasts, and gives the floor back", () => {
		let game = withGate(createFight([], { at: { x: 120, y: 78 } }));
		let before = game.room.world!.ground;
		run(game, FLOOD.first + FILLS + 0.5);
		let at = { x: 120, y: 78 };
		expect(groundAt(game.room, at)).toBe("~");
		expect(shockedWith(game.room, at, [{ x: 170, y: 60 }])).toHaveLength(1);
		expect(game.room.world!.bed).toEqual(before);
		run(game, FLOOD.stays + FILLS);
		expect(game.room.world!.ground).toEqual(before);
		expect(game.room.world!.bed).toBeUndefined();
	});

	test("hits whoever stands before the gate as it opens, once, and says what it was", () => {
		let game = withGate(createFight([], { at: { x: 160, y: 62 } }));
		run(game, FLOOD.first - 0.1);
		expect(game.hero.wounds).toBe(0);
		let kinds = run(game, 2);
		expect(kinds.filter((kind) => kind === "wounded" || kind === "stopped")).toHaveLength(1);
		if (game.hero.wounds > 0) expect(game.lastBlow).toEqual({ by: "trap", trap: "temple" });
		expect(game.hero.y).toBeGreaterThan(70);
	});

	test("hurts nobody away from the gate, and hits a foe before it", () => {
		let game = withGate(createFight([{ species: "skeleton", at: { x: 160, y: 62 } }]));
		firstFoe(game).moves = [];
		game.hero.y = 170;
		let stay = () => {
			Object.assign(game.room.foes[0] ?? {}, { x: 160, y: 62 });
			return false;
		};
		run(game, FLOOD.first - 0.1, { until: stay });
		let kinds = run(game, 1);
		expect(kinds.some((kind) => kind === "hit" || kind === "fell" || kind === "stopped")).toBe(
			true,
		);
		expect(kinds).not.toContain("wounded");
	});
});

describe("its monsters", () => {
	test("the mummy pulls whoever its bandages catch, and slows them", () => {
		let game = createFight([{ species: "mummy", at: { x: 160, y: 72 } }], { awake: true });
		let { y } = game.hero;
		run(game, 4, { until: () => game.hero.slowed > 0 });
		expect(game.hero.slowed).toBeGreaterThan(0);
		run(game, 0.5);
		expect(y - game.hero.y).toBeGreaterThan(20);
	});

	test("the mosaic guard rises with its spear ready, then scatters and comes together over its mark", () => {
		let game = createFight([{ species: "mosaic-guard", at: { x: 160, y: 80 } }]);
		let foe = firstFoe(game);
		run(game, 1);
		expect(mindOf(foe).hidden).toBe(true);
		game.hero.y = 112;
		run(game, 1, { until: () => !mindOf(foe).hidden });
		expect(foe.action).toMatchObject({ kind: "windup", move: "stone-spear" });
		game.hero.y = 172;
		run(game, 5, { until: () => mindOf(foe).hidden });
		expect(foe.action).toMatchObject({ kind: "act", move: "scatter" });
		run(game, 2, { until: () => !mindOf(foe).hidden });
		expect(Math.hypot(foe.x - game.hero.x, foe.y - game.hero.y)).toBeLessThan(40);
	});

	test("the tide priest's wave rolls toward the character and carries them away", () => {
		let game = createFight([{ species: "tide-priest", at: { x: 160, y: 90 } }], { awake: true });
		let foe = firstFoe(game);
		run(game, 3, { until: () => mindOf(foe).marks.length > 0 });
		let lands = mindOf(foe).marks.map((mark) => mark.lands);
		expect(lands).toEqual([...lands].sort((one, other) => one - other));
		let { y } = game.hero;
		let kinds = run(game, 2);
		expect(kinds.some((kind) => kind === "wounded" || kind === "stopped")).toBe(true);
		expect(game.hero.y).toBeGreaterThan(y);
	});

	test("the tide priest strengthens only those who stand in water", () => {
		let game = withGate(
			createFight(
				[
					{ species: "tide-priest", at: { x: 60, y: 160 } },
					{ species: "skeleton", at: { x: 160, y: 70 } },
					{ species: "skeleton", at: { x: 280, y: 160 } },
				],
				{ awake: true, at: { x: 170, y: 176 } },
			),
		);
		game.hero.safe = 99;
		let [priest, soaked, dry] = game.room.foes;
		for (let foe of [soaked!, dry!]) Object.assign(foe, { moves: [] });
		run(game, FLOOD.first - 0.2);
		expect(priest!.action).not.toMatchObject({ move: "tide-hymn" });
		run(game, FLOOD.stays, {
			until: () => {
				soaked!.x = 160;
				soaked!.y = 70;
				dry!.x = 280;
				dry!.y = 160;
				return mindOf(soaked!).roused > 0;
			},
		});
		expect(mindOf(soaked!).roused).toBeGreaterThan(4);
		expect(mindOf(dry!).roused).toBe(0);
	});
});
