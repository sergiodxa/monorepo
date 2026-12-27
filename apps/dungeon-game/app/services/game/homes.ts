/**
 * The inside of each home the character can own, and of the two buildings of the town that work with
 * coins: the bank and the workshop of the artisans. One screen each, with solid ground under what stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HomeStage } from "./economy/state";
import type { Room, Vector } from "./types";

import { createHome, HOME_DOOR, ROOM } from "./floor";
import { standingOn } from "./movement";
import { HOME_SPOT } from "./start";

/** The buildings of the town with a counter and a screen of their own. */
export type VisitId = "bank" | "workshop";

/** The inside of a home: its rows between the walls, and what is used in it. */
interface HomeRoom {
	rows: ReadonlyArray<string>;
	bed: Vector;
	statue: Vector;
	chest: Vector;
	bookcase: Vector;
}

/** The inside of a building with a counter: its rows, where it is used and where its keeper stands. */
interface VisitRoom {
	rows: ReadonlyArray<string>;
	counter: Vector;
	keeper: Vector;
}

/** The homes after the borrowed room. */
const HOME_ROOMS: Readonly<Record<Exclude<HomeStage, "room">, HomeRoom>> = {
	cottage: {
		rows: [
			"####################",
			"####xx...xx.xxx.####",
			"####xx..........####",
			"####.........xxx####",
			"####.........xxx####",
			"####x...........####",
		],
		bed: { x: 78, y: 108 },
		statue: { x: 160, y: 99 },
		chest: { x: 198, y: 104 },
		bookcase: { x: 227, y: 104 },
	},
	house: {
		rows: [
			"####################",
			"###xxx...xx..xxx.###",
			"###xx............###",
			"###..........xxx.###",
			"###..........xxx.###",
			"###xx...........x###",
		],
		bed: { x: 62, y: 108 },
		statue: { x: 160, y: 95 },
		chest: { x: 90, y: 104 },
		bookcase: { x: 74, y: 150 },
	},
	"large-house": {
		rows: [
			"####################",
			"##xxxx..xxxx.xxx.x##",
			"##xxx.............##",
			"##xxx.........xxx.##",
			"##............xxx.##",
			"##x..............x##",
		],
		bed: { x: 57, y: 132 },
		statue: { x: 160, y: 95 },
		chest: { x: 96, y: 104 },
		bookcase: { x: 277, y: 104 },
	},
	mansion: {
		rows: [
			"####################",
			"#xxxx..x.xx.x.xxxxx#",
			"#xxx...............#",
			"#xxx...........xxx.#",
			"#.....x......x.xxx.#",
			"#x................x#",
		],
		bed: { x: 41, y: 132 },
		statue: { x: 160, y: 95 },
		chest: { x: 80, y: 104 },
		bookcase: { x: 286, y: 104 },
	},
};

/** The bank and the workshop. */
const VISIT_ROOMS: Readonly<Record<VisitId, VisitRoom>> = {
	bank: {
		rows: [
			"###xxxxxxxxxxxxxx###",
			"###xxxxxxxxxxxxxx###",
			"###xxxxxxxxxxxxxx###",
			"###xx..........xx###",
			"###..............###",
			"###x............x###",
		],
		counter: { x: 160, y: 104 },
		keeper: { x: 160, y: 90 },
	},
	workshop: {
		rows: [
			"###xx..xxxxxxxxx.###",
			"###....xxxxxx....###",
			"###....xxxxxx....###",
			"###..........xx..###",
			"###.............x###",
			"###xxxx........xx###",
		],
		counter: { x: 160, y: 104 },
		keeper: { x: 160, y: 90 },
	},
};

/** The home a room was made for, which decides how the home and the town look. */
export function stageOf({ home }: Room): HomeStage {
	return home ?? "room";
}

/** A room as large as the screen, with rows of tiles between its walls and a door to the street. */
function roomWith(
	rows: ReadonlyArray<string>,
	building: "home" | VisitId,
	fixtures: Room["fixtures"],
): Room {
	let wall = "#".repeat(ROOM.columns);
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: [wall, wall, wall, wall, ...rows, wall, wall],
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [...fixtures, { kind: "door", building, ...HOME_DOOR }],
		crystals: [],
		visited: true,
	};
}

/** The inside of the character's home at a stage, with its bed, its statue, its chest, its bookcase and its door. */
export function createHomeOf(stage: HomeStage): Room {
	if (stage === "room") return createHome();
	let { bed, bookcase, chest, rows, statue } = HOME_ROOMS[stage];
	let fixtures: Room["fixtures"] = [
		{ kind: "bed", ...bed },
		{ kind: "statue", ...statue },
		{ kind: "chest", ...chest },
		{ kind: "bookcase", ...bookcase },
	];
	return { ...roomWith(rows, "home", fixtures), home: stage };
}

/** How far apart two points are. */
function between(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/** Where the character wakes up in a home: on the free floor nearest to its bed. */
export function bedsideOf(home: Room): Vector {
	let bed = home.fixtures.find(({ kind }) => kind === "bed");
	if (bed === undefined || stageOf(home) === "room") return { ...HOME_SPOT.bed };
	let nearest: Vector | null = null;
	for (let row = 4; row < ROOM.rows - 2; row++) {
		for (let column = 1; column < ROOM.columns - 1; column++) {
			let spot = standingOn(column, row);
			if (home.tiles[row]![column] !== ".") continue;
			if (nearest === null || between(spot, bed) < between(nearest, bed)) nearest = spot;
		}
	}
	return nearest ?? { ...HOME_SPOT.door };
}

/** The inside of the bank or of the workshop: its counter, and the door back to the street. */
export function createVisitRoom(building: VisitId): Room {
	let { counter, rows } = VISIT_ROOMS[building];
	return roomWith(rows, building, [{ kind: "counter", building, ...counter }]);
}

/** Where the one who attends the bank or the workshop stands, behind the counter. */
export function keeperSpotOf(building: VisitId): Vector {
	return VISIT_ROOMS[building].keeper;
}
