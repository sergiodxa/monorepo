/**
 * The places of the dungeon where nobody fights: what a safe zone holds, and the floor cities, each one
 * wide room with a statue in its square, its shops and the people who tell what they remember.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Vector } from "../types";
import type { Fixture } from "../types";

import type { CityBuilding, WorldFixture } from "./types";

import { LANDINGS, ROOM, SCREEN, TILE } from "./geometry";

/** The services somebody attends in every safe zone. */
type SafeService = "banker" | "carrier" | "merchant" | "repairer" | "shelter";

/** Some solid tiles of a row, by the first and the last column. */
interface Base {
	from: number;
	to: number;
	row: number;
}

/** A safe zone: a refuge with a corner for each service and an open floor in the middle. */
export interface SafeZone {
	/** Where each service is used, in front of what it is or under it. */
	spots: Readonly<Record<SafeService | "shrine", Vector>>;
	/** Where whoever attends each service stands. */
	keepers: Readonly<Record<SafeService, Vector>>;
	/** The fire by the tent, by the foot of its logs. */
	fire: Vector;
	/** Where the people with a memory to tell stand, around the fire. */
	tellers: ReadonlyArray<Vector>;
	/** The tile of the barrel beside the shop. */
	barrel: { column: number; row: number };
	bases: ReadonlyArray<Base>;
}

/** What is against the far wall, which leaves clear its door, the stairs, the passage and the way between them. */
const FAR_SIDE = {
	spots: {
		banker: { x: 96, y: 84 },
		repairer: { x: 208, y: 82 },
		shrine: { x: 126, y: 68 },
	},
	keepers: {
		banker: { x: 96, y: 55 },
		repairer: { x: 232, y: 55 },
	},
	/**
	 * The counter with the banker's place, the forge with the smith's, and the ore past the passage. What is
	 * behind a service is solid, so it is used from its front.
	 */
	bases: [
		{ from: 5, to: 6, row: 3 },
		{ from: 5, to: 6, row: 4 },
		{ from: 11, to: 14, row: 3 },
		{ from: 13, to: 14, row: 4 },
		{ from: 18, to: 18, row: 3 },
	],
} as const;

/** The near side as it is before the seed swaps it: the shop, the trips up, and the tent with its fire. */
const NEAR_SIDE = {
	spots: {
		merchant: { x: 56, y: 158 },
		shelter: { x: 258, y: 158 },
		carrier: { x: 120, y: 158 },
	},
	keepers: {
		merchant: { x: 90, y: 160 },
		shelter: { x: 291, y: 160 },
		carrier: { x: 154, y: 160 },
	},
	fire: { x: 214, y: 157 },
	tellers: [
		{ x: 194, y: 172 },
		{ x: 200, y: 136 },
		{ x: 238, y: 138 },
	],
	barrel: { column: 1, row: 9 },
	/** The barrel with the shop, the stall of the trips and the tent, each as deep as what it hides behind. */
	bases: [
		{ from: 1, to: 4, row: 8 },
		{ from: 6, to: 8, row: 8 },
		{ from: 6, to: 8, row: 9 },
		{ from: 15, to: 17, row: 8 },
		{ from: 1, to: 4, row: 9 },
		{ from: 15, to: 17, row: 9 },
	],
} as const;

/** A safe zone in one of its two shapes: the shop on the left and the tent on the right, or swapped. */
export function layOutSafeZone(isSwapped: boolean): SafeZone {
	let across = ({ x, y }: Vector): Vector => ({ x: isSwapped ? SCREEN.width - x : x, y });
	let last = ROOM.columns - 1;
	let { barrel, bases, fire, keepers, spots, tellers } = NEAR_SIDE;
	return {
		spots: {
			...FAR_SIDE.spots,
			merchant: across(spots.merchant),
			shelter: across(spots.shelter),
			carrier: across(spots.carrier),
		},
		keepers: {
			...FAR_SIDE.keepers,
			merchant: across(keepers.merchant),
			shelter: across(keepers.shelter),
			carrier: across(keepers.carrier),
		},
		fire: across(fire),
		tellers: tellers.map(across),
		barrel: { ...barrel, column: isSwapped ? last - barrel.column : barrel.column },
		bases: [
			...FAR_SIDE.bases,
			...bases.map(({ from, row, to }) =>
				isSwapped ? { from: last - to, to: last - from, row } : { from, to, row },
			),
		],
	};
}

/** The safe zone of a floor, whose shape comes from a stream of its own. */
export function safeZoneOn(seed: number, floor: number): SafeZone {
	return layOutSafeZone(createRandom(seed).derive(`safe-zone-${floor}`).bool());
}

/** The safe zone some fixtures belong to, told by the side its tent is on. */
export function safeZoneWith(fixtures: ReadonlyArray<WorldFixture>): SafeZone {
	let shelter = fixtures.find(({ kind }) => kind === "shelter" || kind === "inn");
	return layOutSafeZone(shelter !== undefined && shelter.x < SCREEN.width / 2);
}

/** The tile under the fire of a safe zone. */
function hearthOf({ fire }: SafeZone): { column: number; row: number } {
	return { column: Math.floor(fire.x / TILE), row: Math.floor(fire.y / TILE) };
}

/**
 * The tiles of a safe zone: those of its room, with solid ground under everything that stands. A room that
 * already has the fire of a camp keeps it as its only one.
 */
export function furnishSafeZone(
	tiles: ReadonlyArray<string>,
	zone: SafeZone,
	{ hasCampfire = false }: { hasCampfire?: boolean } = {},
): string[] {
	let hearth = hearthOf(zone);
	return tiles.map((line, y) =>
		Array.from(line, (sign, x) => {
			if (x === hearth.column && y === hearth.row) return hasCampfire ? sign : "x";
			return zone.bases.some(({ from, row, to }) => y === row && x >= from && x <= to) ? "x" : sign;
		}).join(""),
	);
}

/** Whether a safe zone burns a fire of its own, by the solid ground under it. */
export function hasOwnFire(tiles: ReadonlyArray<string>, zone: SafeZone): boolean {
	let { column, row } = hearthOf(zone);
	return tiles[row]?.[column] === "x";
}

/** What a safe zone offers; a city seen while the dungeon was only caves offers its shrine there too, and the night of its inn. */
export function safeFixtures(
	seed: number,
	floor: number,
	{ hasShrine }: { hasShrine: boolean },
): WorldFixture[] {
	let { banker, carrier, merchant, repairer, shelter, shrine } = safeZoneOn(seed, floor).spots;
	let fixtures: WorldFixture[] = [
		{ kind: "merchant", ...merchant },
		{ kind: "repairer", ...repairer },
		{ kind: "banker", ...banker },
		{ kind: "carrier", ...carrier },
		{ kind: hasShrine ? "inn" : "shelter", ...shelter },
	];
	if (hasShrine) fixtures.push({ kind: "shrine", ...shrine });
	return fixtures;
}

/** The size of a floor city, in tiles. */
export const CITY = { columns: 32, rows: 21 } as const;

/** Where the stairs of a city are, one at each end of the avenue along its near wall. */
export const CITY_LANDINGS = {
	up: { x: LANDINGS.left.x, y: 296 },
	down: { x: CITY.columns * TILE - LANDINGS.left.x, y: 296 },
} as const;

/** Where the statue of a city stands, by the middle of its foot, which is also the middle of its square. */
export const CITY_STATUE = { x: 256, y: 208 } as const satisfies Vector;

/** Where the character comes out in a city: beside either stairs, or before the statue when a trip leaves them there. */
export const CITY_ARRIVALS = {
	above: { x: CITY_LANDINGS.up.x + 24, y: 298 },
	below: { x: CITY_LANDINGS.down.x - 24, y: 298 },
	trip: { x: CITY_STATUE.x, y: CITY_STATUE.y + 24 },
} as const satisfies Record<string, Vector>;

/**
 * The boards against the wall of the Guild of a city, one at each side of its door, by the middle of their feet: the notices, and the papers of
 * whoever offers their company there.
 */
export const CITY_BOARDS = [
	{ kind: "street-board", x: 196, y: 128 },
	{ kind: "notice-board", x: 316, y: 128 },
] as const satisfies ReadonlyArray<Pick<Fixture, "kind" | "x" | "y">>;

/** The tile of each lamp around the square of a city. */
export const CITY_LAMPS = [
	{ column: 9, row: 10 },
	{ column: 22, row: 10 },
	{ column: 9, row: 16 },
	{ column: 22, row: 16 },
] as const;

/** The tiles under the statue and the street lamps of a city. */
const CITY_BASES: ReadonlyArray<{ column: number; row: number; columns: number }> = [
	{ column: 15, row: 12, columns: 2 },
	...CITY_LAMPS.map((lamp) => ({ ...lamp, columns: 1 })),
];

/** The buildings of a city, before the seed mirrors them. */
const BUILDINGS: ReadonlyArray<CityBuilding> = [
	{ id: "guild", column: 11, row: 3, columns: 10, rows: 5 },
	{ id: "store", column: 2, row: 3, columns: 6, rows: 4 },
	{ id: "forge", column: 24, row: 3, columns: 6, rows: 4 },
	{ id: "inn", column: 2, row: 10, columns: 6, rows: 4 },
	{ id: "bank", column: 24, row: 10, columns: 6, rows: 4 },
];

/** What is offered in front of each building. */
const SERVICES = {
	store: "merchant",
	forge: "repairer",
	inn: "inn",
	bank: "banker",
	guild: "clerk",
} as const satisfies Record<CityBuilding["id"], WorldFixture["kind"]>;

/** Where the people with a memory to tell stand in a city. */
export const CITY_TELLERS: ReadonlyArray<Vector> = [
	{ x: 200, y: 174 },
	{ x: 312, y: 174 },
	{ x: 192, y: 246 },
];

/** A floor city: its tiles, its buildings and what each one offers in front of its door. */
export function createCity(
	seed: number,
	floor: number,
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
	let fixtures: WorldFixture[] = [
		{ kind: "carrier", x: 320, y: 246 },
		{ kind: "shrine", x: CITY_STATUE.x, y: CITY_STATUE.y + 1 },
	];
	for (let { column, columns: width, id, row, rows: depth } of buildings) {
		let kind = SERVICES[id];
		let door = { x: (column + width / 2) * TILE, y: (row + depth) * TILE + 12 };
		fixtures.push({ kind, ...door });
	}
	return { buildings, fixtures, tiles };
}
