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

import type { Base, Placed, Prop, SafeService } from "./camps";
import type { CityBuilding, RoomWorld, Stratum, WorldFixture } from "./types";

import { CAMPS } from "./camps";
import { LANDINGS, ROOM, SCREEN, TILE } from "./geometry";

/** A safe zone: a refuge with a corner for each service and an open floor in the middle. */
export interface SafeZone {
	/** Where each service is used, in front of what it is or under it. */
	spots: Readonly<Record<SafeService | "shrine", Vector>>;
	/** Where whoever attends each service stands. */
	keepers: Readonly<Record<SafeService, Vector>>;
	/** The fire, by the foot of its logs. */
	fire: Vector;
	/** Where the people with a memory to tell stand, around the fire. */
	tellers: ReadonlyArray<Vector>;
	/** What only stands there. */
	props: ReadonlyArray<Prop>;
	bases: ReadonlyArray<Base>;
}

/** Where the shrine is in a city that was charted as caves, clear of everything of their refuge. */
const SHRINE: Vector = { x: 126, y: 68 };

/** Where whoever tells what they remember stands from the fire, on the side of the middle of the room first. */
const AROUND: ReadonlyArray<Vector> = [
	{ x: 20, y: 15 },
	{ x: 14, y: -21 },
	{ x: -24, y: -19 },
];

/** The services of a refuge by one of their places, those of the far wall and those of the corners together. */
function placesOf<T>(
	services: Readonly<Partial<Record<SafeService, Placed>>>,
	read: (placed: Placed) => T,
): Partial<Record<SafeService, T>> {
	return Object.fromEntries(Object.entries(services).map(([id, placed]) => [id, read(placed)]));
}

/** The safe zone of a stratum in one of its two shapes: as it was drawn, or with its near corners swapped. */
export function layOutSafeZone(stratum: Stratum["id"], isSwapped: boolean): SafeZone {
	let { far, fire, near, props } = CAMPS[stratum];
	let last = ROOM.columns - 1;
	let across = ({ x, y }: Vector): Vector => ({ x: isSwapped ? SCREEN.width - x : x, y });
	let swap = ({ from, row, to }: Base): Base =>
		isSwapped ? { from: last - to, to: last - from, row } : { from, to, row };
	let hearth = across(fire);
	let towards = hearth.x < SCREEN.width / 2 ? 1 : -1;
	let corners = props.near.map((prop) => ({
		...prop,
		column: isSwapped ? last - prop.column : prop.column,
	}));
	return {
		spots: {
			...placesOf(far, ({ spot }) => spot),
			...placesOf(near, ({ spot }) => across(spot)),
			shrine: SHRINE,
		} as SafeZone["spots"],
		keepers: {
			...placesOf(far, ({ keeper }) => keeper),
			...placesOf(near, ({ keeper }) => across(keeper)),
		} as SafeZone["keepers"],
		fire: hearth,
		tellers: AROUND.map(({ x, y }) => ({ x: hearth.x + x * towards, y: hearth.y + y })),
		props: [...props.far, ...corners],
		bases: [
			...Object.values(far).flatMap(({ bases }) => bases),
			...props.far.map(({ column, row }) => ({ from: column, to: column, row })),
			...Object.values(near).flatMap(({ bases }) => bases.map(swap)),
			...corners.flatMap(({ column, row }) =>
				[row - 1, row].map((one) => ({ from: column, to: column, row: one })),
			),
		],
	};
}

/** The safe zone of a floor in some stratum, whose shape comes from a stream of its own. */
export function safeZoneOn(seed: number, floor: number, stratum: Stratum["id"]): SafeZone {
	return layOutSafeZone(stratum, createRandom(seed).derive(`safe-zone-${floor}`).bool());
}

/** The safe zone a room is, told by the corner its services are in. */
export function safeZoneWith({
	fixtures,
	stratum,
}: Pick<RoomWorld, "fixtures" | "stratum">): SafeZone {
	let plain = layOutSafeZone(stratum, false);
	let isPlain = fixtures.every(({ kind, x }) => {
		let service = kind === "inn" ? "shelter" : kind;
		return !isService(service) || plain.spots[service].x === x;
	});
	return isPlain ? plain : layOutSafeZone(stratum, true);
}

/** Whether something in a room is one of the services somebody attends in a refuge. */
function isService(kind: WorldFixture["kind"]): kind is SafeService {
	return kind in CAMPS.caves.far || kind in CAMPS.caves.near;
}

/** What covers the ground of a safe zone, over the floor its furniture leaves. */
export function groundOfZone(tiles: ReadonlyArray<string>, stratum: Stratum["id"]): string[] {
	let { ground } = CAMPS[stratum];
	return tiles.map((line, row) =>
		Array.from(line, (sign, column) =>
			sign === "." ? (ground?.[row - 3]?.[column - 1] ?? ".") : ".",
		).join(""),
	);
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
	{ hasShrine, stratum }: { hasShrine: boolean; stratum: Stratum["id"] },
): WorldFixture[] {
	let { spots } = safeZoneOn(seed, floor, stratum);
	let { banker, carrier, merchant, repairer, shelter, shrine } = spots;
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
