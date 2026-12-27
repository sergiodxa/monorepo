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
import { CITY_LANDINGS, CITY_LIFT, SAFE_SPOTS } from "~/app/services/game/world/places";

import type { Layout, Place, Placement } from "../layout";
import type { PersonId } from "../people";
import type { Stand } from "../town/build";
import type { LitTile, TownLight } from "../town/lights";

import { layRoom } from "../layout";
import { grain } from "../sketch";
import { Stack } from "../town/build";

import { layCity, laySafeZone } from "./refuge";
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
	/** The crystal that beats, by the upper left corner of its tile. */
	beating: ReadonlyArray<Placement>;
	stands: ReadonlyArray<Stand>;
	/** What gives light on its own: lamps, windows and forges, and the lava of the floor. */
	lamps: ReadonlyArray<TownLight>;
	lit: ReadonlyArray<LitTile>;
	embers: ReadonlyArray<Vector>;
	residents: ReadonlyArray<Resident>;
}

/** How high over their feet somebody who waits below holds their light, in units. */
const LANTERN = 12;

/** How many drawings of crystal there are. */
const VEINS = 3;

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

/** Who attends each service of a safe zone or a city, and where they stand beside it in a safe zone. */
const ATTENDANTS = [
	{ kind: "merchant", id: "neighbor-5", step: { x: -32, y: 1 } },
	{ kind: "repairer", id: "neighbor-3", step: { x: 34, y: 8 } },
	{ kind: "banker", id: "banker", step: { x: 0, y: -29 } },
	{ kind: "clerk", id: "clerk", step: { x: 0, y: 0 } },
	{ kind: "carrier", id: "carrier", step: { x: -32, y: 1 } },
	{ kind: "shelter", id: "neighbor-6", step: { x: 32, y: 3 } },
] as const satisfies ReadonlyArray<{
	kind: WorldFixture["kind"];
	id: PersonId;
	step: Vector;
}>;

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

/** Everybody who waits in a room. In a city they stand in front of the doors, at the very spot. */
function residentsOf({ fixtures, kind: room }: RoomWorld): Resident[] {
	let told = 0;
	return fixtures.flatMap(({ fragment, kind, x, y }): Resident[] => {
		if (kind === "teller") {
			let named = fragment === undefined ? undefined : NAMED[fragment];
			return [{ id: named ?? TELLERS[told++ % TELLERS.length]!, x, y }];
		}
		let attendant = ATTENDANTS.find((one) => one.kind === kind);
		if (attendant === undefined) return [];
		let { id, step } = attendant;
		return [room === "city" ? { id, x, y } : { id, x: x + step.x, y: y + step.y }];
	});
}

/** Lays out a room of the dungeon with its world. */
export function layWorld(
	room: Pick<Room, "id" | "tiles"> & { world: RoomWorld },
	place: Place,
): WorldLayout {
	let { world } = room;
	let isCity = world.kind === "city";
	let base: Layout = isCity ? { ground: [], pillars: [], veins: [] } : layRoom(room, place);
	let refuge = null;
	if (isCity) {
		let stops = [...Object.values(CITY_LANDINGS), ...world.fixtures];
		refuge = layCity(
			{ tiles: room.tiles, buildings: world.buildings, stops, lift: CITY_LIFT },
			place.seed + place.floor,
		);
	} else if (world.kind === "safe") refuge = laySafeZone(SAFE_SPOTS);
	let terrain = layTerrain(world.bed ?? world.ground);
	let { moving, still } = splitMoments(terrain.flat);
	let residents = residentsOf(world);
	return {
		ground: [...base.ground, ...(refuge?.ground ?? []), ...still, ...notesOf(world.fixtures)],
		pillars: base.pillars,
		veins: [...base.veins, ...(refuge?.veins ?? [])],
		moving,
		spikes: terrain.spikes,
		thickets: terrain.standing.filter(({ tile }) => tile.endsWith("lower")),
		slits: world.slits.map(({ offset, towards, y }) => ({
			side: towards === 1 ? "left" : "right",
			x: towards === 1 ? 0 : (room.tiles[0]!.length - 1) * TILE,
			y: Math.floor(y / TILE) * TILE,
			offset,
		})),
		beating: world.veins.map(({ x, y }) => ({
			tile: `vein-${Math.floor(grain(x, y, 311) * VEINS)}`,
			x: x - TILE / 2,
			y: y - TILE / 2,
		})),
		stands: [...(refuge?.stands ?? []), ...barricadesOf(room, world), ...gravesOf(world.fixtures)],
		lamps: [
			...(refuge?.lights ?? []),
			...residents.map(({ x, y }): TownLight => ({
				kind: "window",
				x,
				y: y - LANTERN,
				turn: null,
			})),
		],
		lit: refuge?.lit ?? [],
		embers: terrain.lights,
		residents,
	};
}
