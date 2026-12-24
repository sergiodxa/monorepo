/**
 * The places of the dungeon where nobody fights: what a safe zone holds, and the floor cities, each one
 * wide room with its church, its shops and the people who tell what they remember.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Vector } from "../types";

import type { CityBuilding, WorldFixture, WorldProgress } from "./types";

import { LANDINGS, TILE } from "./geometry";
import { godOfCity } from "./strata";

/** Where each service of a safe zone stands, by its feet, with two free rows of floor in front. */
export const SAFE_SPOTS = {
	merchant: { x: 56, y: 142 },
	repairer: { x: 112, y: 142 },
	carrier: { x: 216, y: 142 },
	shelter: { x: 264, y: 142 },
	banker: { x: 112, y: 84 },
	shrine: { x: 200, y: 76 },
} as const satisfies Record<string, Vector>;

/** The columns of a safe zone under its stalls, its forge and its tent, on the row of their feet. */
const SAFE_BASES: ReadonlyArray<readonly [first: number, last: number]> = [
	[2, 8],
	[12, 17],
];

/** The columns under the counter of the banker, against the far wall, on the row before their feet. */
const DESK = { first: 6, last: 7, row: Math.floor(SAFE_SPOTS.banker.y / TILE) - 1 } as const;

/** The tiles of a safe zone: those of its room, with solid ground under each service. */
export function furnishSafeZone(tiles: ReadonlyArray<string>): string[] {
	let base = Math.floor(SAFE_SPOTS.merchant.y / TILE);
	return tiles.map((row, y) =>
		Array.from(row, (sign, x) => {
			let isUnder = y === base && SAFE_BASES.some(([first, last]) => x >= first && x <= last);
			let isDesk = y === DESK.row && x >= DESK.first && x <= DESK.last;
			return isUnder || isDesk ? "x" : sign;
		}).join(""),
	);
}

/** Where the people with a memory to tell stand in a one-screen room, in sight around the stalls. */
export const SAFE_TELLERS: ReadonlyArray<Vector> = [
	{ x: 236, y: 174 },
	{ x: 248, y: 84 },
	{ x: 84, y: 174 },
];

/** What a safe zone offers; a city seen while the dungeon was only caves offers its shrine there too. */
export function safeFixtures(
	seed: number,
	floor: number,
	{ hasShrine, world }: { hasShrine: boolean; world: Pick<WorldProgress, "gods"> },
): WorldFixture[] {
	let { banker, carrier, merchant, repairer, shelter, shrine } = SAFE_SPOTS;
	let fixtures: WorldFixture[] = [
		{ kind: "merchant", ...merchant },
		{ kind: "repairer", ...repairer },
		{ kind: "banker", ...banker },
		{ kind: "carrier", ...carrier },
		{ kind: "shelter", ...shelter },
	];
	if (hasShrine) fixtures.push({ kind: "shrine", god: godOfCity(seed, floor, world), ...shrine });
	return fixtures;
}

/** The size of a floor city, in tiles. */
export const CITY = { columns: 40, rows: 24 } as const;

/** Where the stairs of a city are, one at each end of its far wall. */
export const CITY_LANDINGS = {
	up: LANDINGS.left,
	down: { x: CITY.columns * TILE - LANDINGS.left.x, y: LANDINGS.left.y },
} as const;

/** Where the lift of a city stands, by the middle of its foot, beside whoever sells its trips. */
export const CITY_LIFT = { x: 360, y: 304 } as const satisfies Vector;

/** The tiles under the lift and the street lamps of a city. */
const CITY_BASES: ReadonlyArray<{ column: number; row: number; columns: number }> = [
	{ column: 21, row: 18, columns: 3 },
	{ column: 13, row: 9, columns: 1 },
	{ column: 26, row: 9, columns: 1 },
	{ column: 13, row: 18, columns: 1 },
	{ column: 26, row: 18, columns: 1 },
];

/** The buildings of a city, before the seed mirrors them. */
const BUILDINGS: ReadonlyArray<CityBuilding> = [
	{ id: "church", column: 11, row: 3, columns: 8, rows: 4 },
	{ id: "guild", column: 21, row: 3, columns: 8, rows: 4 },
	{ id: "store", column: 6, row: 9, columns: 6, rows: 3 },
	{ id: "forge", column: 28, row: 9, columns: 6, rows: 3 },
	{ id: "inn", column: 6, row: 16, columns: 6, rows: 3 },
	{ id: "bank", column: 28, row: 16, columns: 6, rows: 3 },
];

/** What is offered in front of each building. */
const SERVICES = {
	church: "shrine",
	store: "merchant",
	forge: "repairer",
	inn: "shelter",
	bank: "banker",
	guild: "clerk",
} as const satisfies Record<CityBuilding["id"], WorldFixture["kind"]>;

/** Where the people with a memory to tell stand in a city. */
export const CITY_TELLERS: ReadonlyArray<Vector> = [
	{ x: 248, y: 176 },
	{ x: 392, y: 176 },
	{ x: 320, y: 232 },
];

/** A floor city: its tiles, its buildings and what each one offers in front of its door. */
export function createCity(
	seed: number,
	floor: number,
	world: Pick<WorldProgress, "gods">,
): { buildings: CityBuilding[]; fixtures: WorldFixture[]; tiles: string[] } {
	let isMirrored = createRandom(seed).derive(`city-${floor}`).bool();
	let { columns, rows } = CITY;
	let buildings = BUILDINGS.map((building) => {
		if (!isMirrored) return { ...building };
		return { ...building, column: columns - building.column - building.columns };
	});
	let solid = [...buildings, ...CITY_BASES.map((base) => ({ ...base, rows: 1 }))];
	let tiles = Array.from({ length: rows }, (_, row) =>
		Array.from({ length: columns }, (_, column) => {
			if (row < 3 || row === rows - 1 || column === 0 || column === columns - 1) return "#";
			let isBuilt = solid.some(
				(one) =>
					column >= one.column &&
					column < one.column + one.columns &&
					row >= one.row &&
					row < one.row + one.rows,
			);
			return isBuilt ? "x" : ".";
		}).join(""),
	);
	let fixtures: WorldFixture[] = [{ kind: "carrier", x: 320, y: 296 }];
	for (let { column, columns: width, id, row, rows: depth } of buildings) {
		let kind = SERVICES[id];
		let door = { x: (column + width / 2) * TILE, y: (row + depth) * TILE + 12 };
		if (kind === "shrine") fixtures.push({ kind, god: godOfCity(seed, floor, world), ...door });
		else fixtures.push({ kind, ...door });
	}
	return { buildings, fixtures, tiles };
}
