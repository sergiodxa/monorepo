/**
 * A safe zone and a floor city can be drawn in any stratum, the city follows the map of the rules, and
 * the marks of the story are on the sheet of every stratum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import {
	CITY_BOARDS,
	CITY_LAMPS,
	CITY_LANDINGS,
	CITY_STATUE,
	createCity,
	furnishSafeZone,
	layOutSafeZone,
} from "~/app/services/game/world/places";

import {
	ABYSS_DOOR,
	beatOf,
	createRefuge,
	createStratum,
	layCity,
	laySafeZone,
	STRATUM_IDS,
} from "./index";

const RULES = createCity(5, 15);
const PLAN = {
	...RULES,
	stops: [CITY_LANDINGS.up, CITY_LANDINGS.down, ...CITY_BOARDS, ...RULES.fixtures],
	square: CITY_STATUE,
	boards: CITY_BOARDS,
	lamps: CITY_LAMPS,
};

/** What hangs on a wall, over no ground of its own. */
const HUNG = /^(wall-torch|lantern-lit)$/;

test("every light on a wall is on one, and clear of the doors", () => {
	let safe = laySafeZone(layOutSafeZone(false)).stands;
	for (let [stands, last] of [
		[safe, 19],
		[layCity(PLAN, 5).stands, 31],
	] as const) {
		let hung = stands.filter(({ tiles }) => HUNG.test(tiles[0]!.tile));
		expect(hung.length).toBeGreaterThan(6);
		for (let { tiles } of hung) {
			let { x, y } = tiles[0]!;
			let isFar = y < 32;
			expect(isFar || x === 0 || x === last * 16, `${x}, ${y}`).toBe(true);
			if (stands !== safe) continue;
			if (isFar) expect(x + 16 <= 144 || x >= 176, `${x}`).toBe(true);
			else expect(y + 16 <= 96 || y >= 128, `${y}`).toBe(true);
		}
	}
});

test.each(STRATUM_IDS)("the safe places are drawn whole in the stone of %s", (id) => {
	let kit = createRefuge(createStratum(id));
	let isDrawn = (tile: string) => {
		let piece = tile.replace(/-\d+-\d+$/, "");
		return tile in kit.tiles || (piece !== tile && `${piece}-0-1` in kit.tiles);
	};
	for (let { ground, lit, stands } of [
		layCity(PLAN, 5),
		laySafeZone(layOutSafeZone(false)),
		laySafeZone(layOutSafeZone(true)),
	]) {
		let tiles = [...ground, ...lit, ...stands.flatMap((stand) => stand.tiles)];
		expect(tiles.filter(({ tile }) => !isDrawn(tile))).toEqual([]);
	}
	for (let grid of Object.values(kit.tiles)) {
		let keys = new Set(grid.join("").replaceAll(".", ""));
		expect([...keys].filter((key) => kit.palette[key] === undefined)).toEqual([]);
	}
});

test("the city covers its whole map, with walls only where the rules have them", () => {
	let { ground, lights, stands } = layCity(PLAN, 5);
	let at = (column: number, row: number) =>
		ground.filter(({ x, y }) => x === column * 16 && y === row * 16).map(({ tile }) => tile);

	for (let [row, line] of RULES.tiles.entries()) {
		for (let [column, kind] of Array.from(line).entries()) {
			let isFloor = at(column, row).some((tile) => /^(slab|cobbles)-/.test(tile));
			expect(isFloor, `${column},${row}`).toBe(kind !== "#");
		}
	}
	let hung = stands.filter(({ tiles }) => HUNG.test(tiles[0]!.tile));
	expect(stands).toHaveLength(RULES.buildings.length + 6 + hung.length);
	expect(lights.length).toBeGreaterThan(5);
});

test("the marks of the story are on every sheet", () => {
	let { tiles } = createStratum("frozen");
	let doors = [
		...Array.from({ length: ABYSS_DOOR.shut }, (_, index) => `abyss-door-shut-${index}-1-1`),
		...Array.from({ length: ABYSS_DOOR.opening }, (_, index) => `abyss-door-open-${index}-1-1`),
	];
	let names = ["carving-0-0", "carving-lit-1-0", "note", "vein-0-awake", ...doors];

	expect(names.filter((name) => !(name in tiles))).toEqual([]);
});

test("the crystal beats once in each turn and rests in between", () => {
	let beats = Array.from({ length: 60 }, (_, index) => beatOf(index / 10, 6));

	expect(Math.max(...beats)).toBeCloseTo(1);
	expect(beats.filter((beat) => beat === 0).length).toBeGreaterThan(25);
	expect(beatOf(1.5, 6)).toBeCloseTo(beatOf(7.5, 6));
});

test("everything that stands in a safe zone is on the solid ground the rules give it", () => {
	for (let isSwapped of [false, true]) {
		let zone = layOutSafeZone(isSwapped);
		let tiles = furnishSafeZone(
			Array.from({ length: 12 }, () => ".".repeat(20)),
			zone,
		);
		let { fires, lights, stands } = laySafeZone(zone);
		for (let { foot, from, tiles: pieces, to } of stands) {
			if (HUNG.test(pieces[0]!.tile)) continue;
			let middle = Math.floor((from.x + to.x) / 2 / 16);
			expect(tiles[Math.floor(foot / 16)]![middle]).toBe("x");
		}
		expect(fires).toEqual([zone.fire]);
		let kinds = new Set(lights.map(({ kind }) => kind));
		expect(kinds).toEqual(new Set(["brazier", "forge", "lamp", "torch"]));
		expect(laySafeZone(zone, false)).toMatchObject({ fires: [] });
	}
});

/** How far what a person carries reaches to their side, past the middle of their feet. */
const ARM = 12;

test("whoever attends a safe zone stands clear of its walls, with what they carry", () => {
	for (let isSwapped of [false, true]) {
		for (let [who, { x }] of Object.entries(layOutSafeZone(isSwapped).keepers)) {
			expect(x - ARM, who).toBeGreaterThanOrEqual(16);
			expect(x + ARM, who).toBeLessThanOrEqual(19 * 16);
		}
	}
});
