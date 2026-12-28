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

import { LANDINGS, ROOM, SCREEN, TILE, WALL_FOOT } from "./geometry";
import { godOfCity } from "./strata";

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
	/** Where the near end of the floor's passage opens in the far wall, and where whoever takes it comes out. */
	passage: { spot: Vector; landing: Vector };
	/** The tile of the barrel beside the shop. */
	barrel: { column: number; row: number };
	bases: ReadonlyArray<Base>;
}

/** What is against the far wall, which leaves its door and the stairs clear, and the corner next to it. */
const FAR_SIDE = {
	spots: {
		banker: { x: 96, y: 84 },
		repairer: { x: 208, y: 82 },
		carrier: { x: 280, y: 94 },
	},
	keepers: {
		banker: { x: 96, y: 55 },
		repairer: { x: 232, y: 55 },
		carrier: { x: 246, y: 104 },
	},
	/** The passage, between the bank and the frame of the door. */
	passage: { spot: { x: 122, y: WALL_FOOT }, landing: { x: 128, y: 88 } },
	/**
	 * The counter with the banker's place, the forge with the smith's, the ore, and the stall of the trips up
	 * to the wall and to whoever attends it. What is behind a service is solid, so it is used from its front.
	 */
	bases: [
		{ from: 5, to: 6, row: 3 },
		{ from: 5, to: 6, row: 4 },
		{ from: 11, to: 18, row: 3 },
		{ from: 14, to: 18, row: 4 },
		{ from: 15, to: 18, row: 5 },
	],
} as const;

/** The two near corners as they are before the seed swaps them: the shop, and the tent with its fire. */
const NEAR_SIDE = {
	spots: {
		merchant: { x: 56, y: 158 },
		shelter: { x: 264, y: 158 },
		shrine: { x: 128, y: 170 },
	},
	keepers: { merchant: { x: 90, y: 160 }, shelter: { x: 298, y: 160 } },
	fire: { x: 216, y: 157 },
	tellers: [
		{ x: 184, y: 160 },
		{ x: 200, y: 136 },
		{ x: 238, y: 138 },
	],
	barrel: { column: 1, row: 9 },
	/** The barrel with the stall, and the tent, each as deep as what it hides behind. */
	bases: [
		{ from: 1, to: 4, row: 8 },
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
			shrine: across(spots.shrine),
		},
		keepers: {
			...FAR_SIDE.keepers,
			merchant: across(keepers.merchant),
			shelter: across(keepers.shelter),
		},
		fire: across(fire),
		tellers: tellers.map(across),
		passage: FAR_SIDE.passage,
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
	let shelter = fixtures.find(({ kind }) => kind === "shelter");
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

/** What a safe zone offers; a city seen while the dungeon was only caves offers its shrine there too. */
export function safeFixtures(
	seed: number,
	floor: number,
	{ hasShrine, world }: { hasShrine: boolean; world: Pick<WorldProgress, "gods"> },
): WorldFixture[] {
	let { banker, carrier, merchant, repairer, shelter, shrine } = safeZoneOn(seed, floor).spots;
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
