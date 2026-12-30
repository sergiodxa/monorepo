/**
 * Lays out a room of the dungeon with everything its world puts in it, over the walls and the floor every
 * room has: terrain, traps, marks of the story, a safe zone's stalls or a whole city. It only names
 * tiles, by what never changes in the room; what moves is chosen when it is drawn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "~/app/services/game/types";
import type { FragmentId, RoomWorld, WorldFixture } from "~/app/services/game/world/types";

import { TILE } from "~/app/services/game/floor";
import {
	CITY_BOARDS,
	CITY_LAMPS,
	CITY_LANDINGS,
	CITY_STATUE,
	hasOwnFire,
	safeZoneWith,
} from "~/app/services/game/world/places";

import type { Layout, Place, Placement } from "../layout";
import type { PersonId } from "../people";
import type { Stand } from "../town/build";
import type { LitTile, TownLight } from "../town/lights";

import { clearOf, layEnormous } from "../enormous/index";
import { layRoom } from "../layout";
import { dressOddity, isUnderOddity } from "../oddities/index";
import { growCrystals, LAIR_LIGHTS, openWay } from "../tiamat/lair";
import { Stack } from "../town/build";

import type { CrystalPlace } from "./crystal";

import { crystalsOf, isUnder } from "./crystal";
import { layCity, layHall, laySafeZone, laySanctuary } from "./refuge";
import { layTerrain } from "./terrain";

/** A slit in a side wall. */
export interface SlitPlace extends Vector {
	side: "left" | "right";
	offset: number;
}

/** Someone who waits in a room, by their feet. */
export interface Resident extends Vector {
	id: PersonId;
}

/** What the world of a room adds to its layout. */
export interface WorldLayout extends Layout {
	/** What moves on the floor, once for each of its moments. */
	moving: ReadonlyArray<ReadonlyArray<Placement>>;
	/** The upper left corner of each plate of spikes, and of each thicket by its lower tile. */
	spikes: ReadonlyArray<Vector>;
	thickets: ReadonlyArray<Placement>;
	slits: ReadonlyArray<SlitPlace>;
	/** The veins of crystal in its far wall. */
	crystals: ReadonlyArray<CrystalPlace>;
	stands: ReadonlyArray<Stand>;
	/** What gives light on its own: lamps, windows and forges, and the lava of the floor. */
	lamps: ReadonlyArray<TownLight>;
	lit: ReadonlyArray<LitTile>;
	embers: ReadonlyArray<Vector>;
	/** Where a fire burns that is part of the place, by the foot of its logs. */
	fires: ReadonlyArray<Vector>;
	residents: ReadonlyArray<Resident>;
}

/** How high over their feet somebody who waits below holds their light, in units. */
const LANTERN = 12;

/** Splits terrain in what stays the same at every moment, to join the floor, and what moves. */
function splitMoments(
	flat: ReadonlyArray<ReadonlyArray<Placement>>,
): Pick<WorldLayout, "moving"> & { still: Placement[] } {
	let isStill = (index: number) =>
		flat.every((moment) => moment[index]!.tile === flat[0]![index]!.tile);
	return {
		still: flat[0]!.filter((_, index) => isStill(index)),
		moving: flat.map((moment) => moment.filter((_, index) => !isStill(index))),
	};
}

/** Every run of solid ground on the rows of a barricade, as barricades of any length. */
function barricadesOf({ tiles }: Pick<Room, "tiles">, { fixtures, kind }: RoomWorld): Stand[] {
	let build = (row: number, first: number, length: number) => {
		let stack = new Stack(row);
		for (let index = 0; index < length; index++) {
			let end = "m";
			if (index === 0) end = "w";
			else if (index === length - 1) end = "e";
			stack.put(`barricade-${end}-upper`, first + index, row - 1);
			stack.put(`barricade-${end}-lower`, first + index, row);
		}
		return stack.stand();
	};
	let runs = fixtures
		.filter((fixture) => fixture.kind === "barricade")
		.map(({ x, y }) => build(Math.floor(y / TILE), Math.floor(x / TILE) - 1, 3));
	if (kind !== "barricade") return runs;
	for (let [row, line] of tiles.entries()) {
		for (let run of line.matchAll(/x+/g)) runs.push(build(row, run.index, run[0].length));
	}
	return runs;
}

/** The notes left on the floor of a room. */
function notesOf(fixtures: ReadonlyArray<WorldFixture>): Placement[] {
	return fixtures
		.filter(({ kind }) => kind === "note")
		.map(({ x, y }) => ({ tile: "note", x: x - TILE / 2, y: y - TILE / 2 }));
}

/** The graves of a room, each with its mound at the feet of whoever visits it. */
function gravesOf(fixtures: ReadonlyArray<WorldFixture>): Stand[] {
	return fixtures
		.filter(({ kind }) => kind === "grave")
		.map(({ used, x, y }) => {
			let name = used === true ? "grave-open" : "grave";
			let row = y / TILE - 1;
			let column = x / TILE - 0.5;
			return new Stack(row)
				.put(`${name}-upper`, column, row - 1)
				.put(`${name}-lower`, column, row)
				.stand();
		});
}

/** Who attends each service of a safe zone or a city. */
const ATTENDANTS = {
	merchant: "neighbor-5",
	repairer: "neighbor-3",
	banker: "banker",
	clerk: "clerk",
	carrier: "carrier",
	shelter: "neighbor-6",
	inn: "neighbor-6",
} as const satisfies Partial<Record<WorldFixture["kind"], PersonId>>;

/** Whether somebody attends a service. */
function isAttended(kind: WorldFixture["kind"]): kind is keyof typeof ATTENDANTS {
	return Object.hasOwn(ATTENDANTS, kind);
}

/** The looks of the ones who tell what they remember. */
const TELLERS: ReadonlyArray<PersonId> = ["porter", "cook", "cobbler"];

/** The ones with a look of their own, by what they remember. */
const NAMED: Readonly<Partial<Record<FragmentId, PersonId>>> = {
	"friend-1": "porter",
	"friend-2": "cook",
	"friend-3": "cobbler",
	"friend-4": "ema",
	"friend-5": "ilan",
	"friend-6": "ema",
};

/** Everybody who waits in a room. In a city they stand in front of the doors, at the very spot of their service. */
function residentsOf({ fixtures, kind: room, stratum }: RoomWorld): Resident[] {
	let told = 0;
	let { keepers } = safeZoneWith({ fixtures, stratum });
	return fixtures.flatMap(({ fragment, kind, x, y }): Resident[] => {
		if (kind === "teller") {
			let named = fragment === undefined ? undefined : NAMED[fragment];
			return [{ id: named ?? TELLERS[told++ % TELLERS.length]!, x, y }];
		}
		if (!isAttended(kind)) return [];
		let id = ATTENDANTS[kind];
		if (room === "city" || kind === "clerk") return [{ id, x, y }];
		return [{ id, ...keepers[kind === "inn" ? "shelter" : kind] }];
	});
}

/** Half the width of the wall the door of the lair takes, in units. */
const DOORWAY = 40;

/** Whether a point of the far wall is clear of the door of the lair, which would cover what grows there. */
function isBeside({ fixtures }: RoomWorld, x: number): boolean {
	let door = fixtures.find(({ kind }) => kind === "lair-door");
	return door === undefined || Math.abs(x - door.x) > DOORWAY;
}

/** The walls and the floor of a room. */
function layBase(
	{ id, tiles, world }: Pick<Room, "id" | "tiles"> & { world: RoomWorld },
	place: Place,
): Layout {
	if (world.kind !== "lair") {
		let { ground, pillars, veins } = layRoom({ id, tiles }, place);
		let grown = clearOf(veins, world);
		let hidden = new Set(veins.filter((vein) => !grown.includes(vein)));
		return {
			ground: ground.filter((one) => !hidden.has(one)),
			pillars,
			veins: grown.filter(({ x }) => isBeside(world, x)),
		};
	}
	let { ground, pillars } = layRoom({ id, tiles: openWay(tiles) }, place);
	return { ground: ground.filter(({ tile }) => !tile.startsWith("vein")), pillars, veins: [] };
}

/** Lays out a room of the dungeon with its world. */
export function layWorld(
	room: Pick<Room, "id" | "tiles"> & { world: RoomWorld },
	place: Place,
): WorldLayout {
	let { world } = room;
	let isCity = world.kind === "city";
	let isLair = world.kind === "lair";
	let bare = isCity ? { ground: [], pillars: [], veins: [] } : layBase(room, place);
	let { base, flat, stands } = dressOddity(bare, world);
	let { oddity } = world;
	let free = base.ground.filter((at) => oddity === undefined || !isUnderOddity(at, oddity));
	let [beside, over] = [clearOf(free, world), free].map((ground) =>
		crystalsOf(room, { ground }, place.seed).filter(({ from }) =>
			isBeside(world, from.x + TILE * 1.5),
		),
	);
	let crystals = beside!.length > 0 ? beside! : over!;
	let isBare = (at: Placement) => !at.tile.startsWith("vein") || !isUnder(at, crystals);
	let refuge = null;
	if (isCity) {
		let stops = [...Object.values(CITY_LANDINGS), ...CITY_BOARDS, ...world.fixtures];
		refuge = layCity(
			{
				tiles: room.tiles,
				buildings: world.buildings,
				stops,
				square: CITY_STATUE,
				boards: CITY_BOARDS,
				lamps: CITY_LAMPS,
			},
			place.seed + place.floor,
		);
	} else if (world.kind === "safe") {
		let zone = safeZoneWith(world);
		refuge = laySafeZone(zone, hasOwnFire(room.tiles, zone));
	} else if (world.kind === "hall") {
		refuge = layHall(room.tiles[0]!.length);
	} else if (world.kind === "sanctuary") {
		refuge = laySanctuary();
	}
	let terrain = layTerrain(world.bed ?? world.ground);
	let { moving, still } = splitMoments(terrain.flat);
	let residents = residentsOf(world);
	return {
		ground: [
			...base.ground.filter(isBare),
			...(refuge?.ground ?? []),
			...still,
			...layEnormous(room),
			...crystals.flatMap(({ asleep }) => asleep),
			...flat,
			...notesOf(world.fixtures),
		],
		pillars: isLair ? growCrystals(base.pillars) : base.pillars,
		veins: [...base.veins.filter(isBare), ...(refuge?.veins ?? [])],
		moving,
		spikes: terrain.spikes,
		thickets: terrain.standing.filter(({ tile }) => tile.endsWith("lower")),
		slits: world.slits.map(({ offset, towards, x, y }) => ({
			side: towards === 1 ? "left" : "right",
			x: towards === 1 ? x - TILE - 4 : x + 4,
			y: Math.floor(y / TILE) * TILE,
			offset,
		})),
		crystals,
		stands: [
			...stands,
			...(refuge?.stands ?? []),
			...barricadesOf(room, world),
			...gravesOf(world.fixtures),
		],
		lamps: [
			...(refuge?.lights ?? []),
			...(isLair ? LAIR_LIGHTS : []),
			...residents.map(({ x, y }): TownLight => ({
				kind: "window",
				x,
				y: y - LANTERN,
				turn: null,
			})),
		],
		lit: refuge?.lit ?? [],
		embers: terrain.lights,
		fires: refuge?.fires ?? [],
		residents,
	};
}
