/**
 * Every stratum gives a room all it asks for: whole tiles with a color for each key, walls that nobody
 * takes for floor, terrain that closes its shores, and every door, trap and broken pillar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { NewStyleId } from "~/app/services/game/world/types";

import { buildTiles, ROOM } from "~/app/services/game/floor";
import { stratumOfStyle } from "~/app/services/game/world/strata";
import { NEW_STYLES } from "~/app/services/game/world/types";

import { layRoom } from "../layout";
import { TILE as CELL } from "../sketch";
import { STYLE_LOOKS } from "../styles/looks";

import { lightnessOf } from "./kit";
import { knownLook } from "./paint";

import type { StratumId, WholeStratum } from "./index";

import {
	createAbyss,
	createStratum,
	DOOR_FRAMES,
	DOOR_PLACES,
	layDoor,
	layFrame,
	layTerrain,
	SEAL_FRAMES,
	SLITS,
	SPIKES,
	STRATUM_IDS,
	TERRAINS,
} from "./index";

const ROOM_TILES = buildTiles(
	Array.from({ length: 8 }, (_, row) => (row === 2 ? "....o........o...." : ".".repeat(18))),
	{ up: 1, down: 2, left: 3, right: 4 },
);

const STRATA: [string, WholeStratum][] = [
	...STRATUM_IDS.map((id): [StratumId, WholeStratum] => [id, createStratum(id)]),
	...NEW_STYLES.filter((id) => STYLE_LOOKS[id] !== null).map((id): [string, WholeStratum] => [
		id,
		createStratum(stratumOfStyle(id), 0, id),
	]),
	["abyss", createAbyss(["frozen", "forge"], { stratum: "forge", style: null })],
	...NEW_STYLES.map((style): [string, WholeStratum] => {
		let stratum = stratumOfStyle(style);
		let other: StratumId = stratum === "forge" ? "caves" : "forge";
		return [`abyss dressed as the ${style}`, createAbyss([stratum, other], { stratum, style })];
	}),
];

/** The average red, green, blue and lightness of some tiles, without their empty pixels. */
function colorOf({ palette, tiles }: WholeStratum, names: string[]) {
	let paints = names.flatMap((name) => Array.from(tiles[name]!.join("").replaceAll(".", "")));
	let sum = [0, 0, 0, 0];
	for (let key of paints) {
		let paint = palette[key]!;
		for (let part of [0, 1, 2]) {
			sum[part]! += Number.parseInt(paint.slice(part * 2 + 1, part * 2 + 3), 16);
		}
		sum[3]! += lightnessOf(paint);
	}
	return sum.map((value) => value / paints.length);
}

describe.each(STRATA)("the stratum %s", (name, stratum) => {
	test("has whole tiles and a color for each key", () => {
		for (let grid of Object.values(stratum.tiles)) {
			expect(grid).toHaveLength(CELL);
			expect(grid.every((row) => row.length === CELL)).toBe(true);
			let keys = new Set(grid.join("").replaceAll(".", ""));
			expect([...keys].filter((key) => stratum.palette[key] === undefined)).toEqual([]);
		}
	});

	test("has every tile that a room with four doors asks for, on any seed", () => {
		for (let seed = 1; seed < 30; seed++) {
			let room = { id: seed, tiles: ROOM_TILES };
			let { ground, pillars } = layRoom(room, { place: "floor", seed, floor: 1 });
			let missing = [...ground, ...pillars].filter(({ tile }) => !(tile in stratum.tiles));

			expect(missing).toEqual([]);
		}
	});

	test.skipIf(name === "caves")("tells its walls from its floor by their light", () => {
		let wall = colorOf(stratum, ["face-0-upper", "face-0-lower"]);
		let floor = colorOf(stratum, ["slab-single-0", "slab-single-1", "slab-wide-w-0"]);
		let apart = Math.hypot(...[0, 1, 2].map((part) => wall[part]! - floor[part]!));

		expect(apart).toBeGreaterThan(30);
		expect(wall[3]!).toBeGreaterThan(floor[3]! + 0.05);
	});

	test("has its traps, its broken pillar and its ways between floors", () => {
		let { passage, stairsDown, stairsUp } = stratum.ways;
		let slits = Object.values(SLITS).flatMap((slit) =>
			Object.keys(DOOR_PLACES).map((side) => `${slit}-${side}`),
		);
		let names = [...Object.values(SPIKES), ...slits, "pillar-cracked-upper", "rubble"];

		expect(names.filter((name) => !(name in stratum.tiles))).toEqual([]);
		for (let { grid, palette } of [passage, stairsDown, stairsUp]) {
			let keys = new Set(grid.join("").replaceAll(".", ""));
			expect([...keys].filter((key) => palette[key] === undefined)).toEqual([]);
		}
	});

	test("frames the doorways of every wall with its own stone", () => {
		let keys = new Set(
			["jamb-w-upper", "jamb-w-lower"].flatMap((tile) => stratum.tiles[tile]!.join("")).join(""),
		);
		for (let side of Object.keys(DOOR_PLACES) as (keyof typeof DOOR_PLACES)[]) {
			let frame = layFrame(side);
			expect(frame).toHaveLength(side === "up" ? 0 : 2);
			for (let { tile } of frame) {
				let drawn = stratum.tiles[tile]!.join("");
				expect(drawn.replaceAll(".", "").length).toBeGreaterThan(200);
				expect(Array.from(drawn).filter((key) => key !== "." && !keys.has(key))).toEqual([]);
			}
		}
	});

	test("shuts and seals a doorway in every wall", () => {
		for (let side of Object.keys(DOOR_PLACES) as (keyof typeof DOOR_PLACES)[]) {
			for (let [kind, frames] of [
				["door", DOOR_FRAMES],
				["seal", SEAL_FRAMES],
			] as const) {
				for (let frame = 0; frame < frames; frame++) {
					let drawn = layDoor(kind, side, frame).filter(({ tile }) => tile in stratum.tiles);
					expect(drawn.length).toBeGreaterThan(0);
				}
			}
		}
	});

	test("has every shore of its terrain", () => {
		for (let terrain of stratum.terrains) {
			let { key } = TERRAINS[terrain];
			for (let seed = 0; seed < 24; seed++) {
				let map = Array.from({ length: ROOM.rows }, (_row, row) =>
					Array.from({ length: ROOM.columns }, (_column, column) =>
						Math.sin(column * (seed + 1) + row * 2.3 + seed) > -0.3 ? key : ".",
					).join(""),
				);
				let { flat, standing } = layTerrain(map);
				let missing = [...flat.flat(), ...standing].filter(({ tile }) => !(tile in stratum.tiles));

				expect(missing).toEqual([]);
			}
		}
	});
});

describe("the dark", () => {
	/** The dark as the player sees it over black, by its red, green and blue. */
	let seen = STRATA.map(([name, { light }]) => {
		let { color, strength } = light.night;
		let parts = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16) * strength);
		return { name, parts, strength, light: lightnessOf(color) * 255 * strength };
	});

	test("has a color in every place, as deep in all of them, and hides as much as ever", () => {
		for (let { light, name, parts, strength } of seen) {
			expect(light, name).toBeGreaterThan(20);
			expect(light, name).toBeLessThan(30);
			expect(Math.max(...parts) - Math.min(...parts), name).toBeGreaterThan(18);
			expect(strength, name).toBeGreaterThanOrEqual(0.92);
		}
	});

	test("tells the strata apart", () => {
		let whole = seen.filter(
			({ name }) => name === "abyss" || STRATUM_IDS.some((id) => id === name),
		);
		expect(whole).toHaveLength(6);
		for (let one of whole) {
			for (let other of whole) {
				if (one === other) continue;
				let apart = Math.hypot(...one.parts.map((part, index) => part - other.parts[index]!));
				expect(apart, `${one.name} and ${other.name}`).toBeGreaterThan(12);
			}
		}
	});
});

test("no two terrains share a key, and spikes share none of them", () => {
	let keys = Object.values(TERRAINS).map(({ key }) => key);

	expect(new Set([...keys, "^", "."]).size).toBe(keys.length + 2);
	expect(layTerrain(["..^.", "...."]).spikes).toEqual([{ x: 32, y: 0 }]);
});

test("a lake of lava is lit by a few lights, far from each other", () => {
	let { lights } = layTerrain(Array.from({ length: 6 }, () => "l".repeat(12)));

	expect(lights.length).toBeGreaterThan(3);
	expect(lights.length).toBeLessThan(20);
});

test("only a look made of strata of the dungeon is painted", () => {
	let look = {
		rules: ["forest", "caves"],
		isAbyss: true,
		den: null,
		isLair: false,
		isDyed: true,
		colors: 0,
		stratum: "caves",
		style: "mine",
	} as const;

	expect(knownLook(look)).toEqual(look);
	expect(knownLook({ ...look, style: null })).toEqual({ ...look, style: null });
	expect(knownLook({ ...look, stratum: "toString" as StratumId })).toBeNull();
	expect(knownLook({ ...look, rules: ["forest", "__proto__" as StratumId] })).toBeNull();
	expect(knownLook({ ...look, style: "constructor" as NewStyleId })).toBeNull();
});
