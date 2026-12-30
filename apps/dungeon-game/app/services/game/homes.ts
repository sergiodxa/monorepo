/**
 * The rooms of each home the character can own, which open to one another as the ones of the dungeon do,
 * and the inside of the two buildings of the town that work with coins: the bank and the workshop.
 * Each room is one screen, with solid ground under what stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HomeStage } from "./economy/state";
import type { BuildingId, HouseId, Room, Side, Vector } from "./types";

import { createHome, HOME_DOOR, ROOM, SIDES, STEPS, TILE } from "./floor";
import { standingOn } from "./movement";
import { HOME_SPOT } from "./start";

/** The buildings of the town with a counter and a screen of their own. */
export type VisitId = "bank" | "workshop";

/** The buildings with a counter whose inside is made here. */
export type CounterId = VisitId | HouseId;

/** Every room of the homes after the borrowed one, whose first room is named after its home. */
export type HomeRoomId =
	| "cottage"
	| "house"
	| "house-bedroom"
	| "large-house"
	| "large-house-bedroom"
	| "large-house-store"
	| "mansion"
	| "mansion-bedroom"
	| "mansion-store"
	| "mansion-study";

/** One room of a home: its rows between the walls, the openings to the others, and what is used in it. */
interface HomeRoom {
	id: HomeRoomId;
	/** Its place on the grid of the home, one step from the entrance. */
	at: Vector;
	rows: ReadonlyArray<string>;
	/** The room each opening leads to, by its turn in the home. */
	doors: Room["doors"];
	bed?: Vector;
	statue?: Vector;
	chest?: Vector;
	bookcase?: Vector;
}

/** What can be used in a home, in the order its fixtures are listed. */
const HOME_FIXTURES = ["bed", "statue", "chest", "bookcase"] as const;

/** The inside of a building with a counter: its rows, where it is used and where its keeper stands. */
interface VisitRoom {
	rows: ReadonlyArray<string>;
	counter: Vector;
	keeper: Vector;
}

/** The columns of an opening in the far wall of a room, and in the near wall of the one behind it. */
const PASSAGE: ReadonlyArray<number> = [14, 15];

/**
 * The homes after the borrowed room. The entrance comes first and touches every other room, so whatever
 * the character goes for is never more than one opening away from the street.
 */
const HOME_ROOMS: Readonly<Record<Exclude<HomeStage, "room">, ReadonlyArray<HomeRoom>>> = {
	cottage: [
		{
			id: "cottage",
			at: { x: 0, y: 0 },
			doors: {},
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
	],
	house: [
		{
			id: "house",
			at: { x: 0, y: 0 },
			doors: { left: 1 },
			rows: [
				"####################",
				"#...xxx..xx.xx..####",
				"................####",
				"............xxx.####",
				"#...........xxx.####",
				"#x.............x####",
			],
			statue: { x: 160, y: 95 },
			bookcase: { x: 208, y: 104 },
		},
		{
			id: "house-bedroom",
			at: { x: -1, y: 0 },
			doors: { right: 0 },
			rows: [
				"####################",
				"######xxx....xx.x.x#",
				"######xx............",
				"######..............",
				"######.............#",
				"######x...........x#",
			],
			bed: { x: 110, y: 108 },
			chest: { x: 266, y: 104 },
		},
	],
	"large-house": [
		{
			id: "large-house",
			at: { x: 0, y: 0 },
			doors: { left: 1, right: 2 },
			rows: [
				"####################",
				"#...xxx.xxxx.xx....#",
				"....................",
				"....................",
				"#..................#",
				"#x.xx.........xxx.x#",
			],
			statue: { x: 160, y: 95 },
			bookcase: { x: 224, y: 104 },
		},
		{
			id: "large-house-bedroom",
			at: { x: -1, y: 0 },
			doors: { right: 0 },
			rows: [
				"####################",
				"######xxxx...xx..x.#",
				"######xxx...........",
				"######xxx...........",
				"######.............#",
				"######x...........x#",
			],
			bed: { x: 121, y: 132 },
		},
		{
			id: "large-house-store",
			at: { x: 1, y: 0 },
			doors: { left: 0 },
			rows: [
				"####################",
				"#.xxx..x..xxxx######",
				"..............######",
				"........xxx...######",
				"#.......xxx...######",
				"#xx........xxx######",
			],
			chest: { x: 122, y: 104 },
		},
	],
	mansion: [
		{
			id: "mansion",
			at: { x: 0, y: 0 },
			doors: { left: 1, right: 2, up: 3 },
			rows: [
				"##############..####",
				"#x.....x.xx.xx..x.x#",
				"....................",
				"....................",
				"#..................#",
				"#x.xx..........xx.x#",
			],
			statue: { x: 160, y: 95 },
		},
		{
			id: "mansion-bedroom",
			at: { x: -1, y: 0 },
			doors: { right: 0 },
			rows: [
				"####################",
				"#####xxxx.xxxxx...x#",
				"#####xxx............",
				"#####xxx............",
				"#####..............#",
				"#####x............x#",
			],
			bed: { x: 105, y: 132 },
		},
		{
			id: "mansion-store",
			at: { x: 1, y: 0 },
			doors: { left: 0 },
			rows: [
				"####################",
				"#.xxx.x.xx.x.xxx.###",
				".................###",
				".................###",
				"#................###",
				"#xx..........xxxx###",
			],
			chest: { x: 138, y: 104 },
		},
		{
			id: "mansion-study",
			at: { x: 0, y: -1 },
			doors: { down: 0 },
			rows: [
				"####################",
				"##.xxx.xxxxxx....x##",
				"##................##",
				"##................##",
				"##.xxx............##",
				"##x..............x##",
			],
			bookcase: { x: 160, y: 104 },
		},
	],
};

/** The bank, the workshop, and the kitchen and the barber's in their houses. */
const VISIT_ROOMS: Readonly<Record<CounterId, VisitRoom>> = {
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
	"house-1": {
		rows: [
			"###xxxxxxxxxxxxx.###",
			"###x...xxxxxx....###",
			"###....xxxxxx....###",
			"###xx..........xx###",
			"###xx..........xx###",
			"###..............###",
		],
		counter: { x: 160, y: 104 },
		keeper: { x: 160, y: 90 },
	},
	"house-5": {
		rows: [
			"###....xxxxxx....###",
			"###..x.xxxxxx..x.###",
			"###....xxxxxx....###",
			"###............xx###",
			"###..............###",
			"###x............x###",
		],
		counter: { x: 160, y: 104 },
		keeper: { x: 160, y: 90 },
	},
};

/** The home a room was made for, which decides how the home and the town look. */
export function stageOf({ home }: Room): HomeStage {
	return home ?? "room";
}

/** The room of a home the character is in, or null in the borrowed one and outside of homes. */
export function homeRoomOf(room: Room): HomeRoomId | null {
	let stage = stageOf(room);
	return stage === "room" ? null : (HOME_ROOMS[stage][room.id]?.id ?? null);
}

/** The tiles of a room as large as the screen, with an opening in its far or its near wall when it has one. */
function tilesWith(rows: ReadonlyArray<string>, doors: Room["doors"] = {}): string[] {
	let wall = "#".repeat(ROOM.columns);
	let open = Array.from(wall, (tile, column) => (PASSAGE.includes(column) ? "." : tile)).join("");
	let far = doors.up === undefined ? wall : open;
	let near = doors.down === undefined ? wall : open;
	return [far, far, far, far, ...rows, near, near];
}

/** A building of one room, with a door to the street. */
function roomWith(
	rows: ReadonlyArray<string>,
	building: "home" | CounterId,
	fixtures: Room["fixtures"],
): Room {
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: tilesWith(rows),
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [...fixtures, { kind: "door", building, ...HOME_DOOR }],
		crystals: [],
		visited: true,
	};
}

/**
 * The rooms of the character's home at a stage, each with what is used in it. The first is the entrance,
 * the one with the door to the street.
 */
export function createHomeOf(stage: HomeStage): Room[] {
	if (stage === "room") return [createHome()];
	return HOME_ROOMS[stage].map((plan, id): Room => {
		let fixtures = HOME_FIXTURES.flatMap((kind): Room["fixtures"] => {
			let at = plan[kind];
			return at === undefined ? [] : [{ kind, ...at }];
		});
		let whole = roomWith(plan.rows, "home", fixtures);
		if (id > 0) whole.fixtures = fixtures;
		let { at, doors, rows } = plan;
		return {
			...whole,
			id,
			at: { ...at },
			doors: { ...doors },
			tiles: tilesWith(rows, doors),
			home: stage,
		};
	});
}

/** How far apart two points are. */
function between(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/** Where the character wakes up in a home: the room of its bed, and the free floor nearest to it. */
export function bedsideOf(home: ReadonlyArray<Room>): Vector & { room: number } {
	let room = home.findIndex(({ fixtures }) => fixtures.some(({ kind }) => kind === "bed"));
	let chamber = home[room];
	let bed = chamber?.fixtures.find(({ kind }) => kind === "bed");
	if (chamber === undefined || bed === undefined) return { room: 0, ...HOME_SPOT.door };
	if (stageOf(chamber) === "room") return { room, ...HOME_SPOT.bed };
	let nearest: Vector | null = null;
	for (let row = 4; row < ROOM.rows - 2; row++) {
		for (let column = 1; column < ROOM.columns - 1; column++) {
			let spot = standingOn(column, row);
			if (chamber.tiles[row]![column] !== ".") continue;
			if (nearest === null || between(spot, bed) < between(nearest, bed)) nearest = spot;
		}
	}
	return { room, ...(nearest ?? HOME_SPOT.door) };
}

/** The side of a room to leave through to get to another by the fewest openings, or null when no way leads there. */
export function sideTowards(rooms: ReadonlyArray<Room>, from: number, to: number): Side | null {
	let reached = new Set([to]);
	for (let next of reached) {
		for (let [id, { doors }] of rooms.entries()) {
			let side = SIDES.find((one) => doors[one] === next);
			if (side === undefined || reached.has(id)) continue;
			if (id === from) return side;
			reached.add(id);
		}
	}
	return null;
}

/** The middle of the opening of a room to one of its sides, on the edge of the room. */
export function openingOf({ tiles }: Room, side: Side): Vector {
	let { x, y } = STEPS[side];
	let [columns, rows] = [tiles[0]!.length, tiles.length];
	let isAcross = x !== 0;
	let edge = Array.from({ length: isAcross ? rows : columns }, (_, index) =>
		isAcross ? tiles[index]![x < 0 ? 0 : columns - 1] : tiles[y < 0 ? 0 : rows - 1]![index],
	);
	let along = ((edge.indexOf(".") + edge.lastIndexOf(".") + 1) / 2) * TILE;
	return isAcross
		? { x: x < 0 ? 0 : columns * TILE, y: along }
		: { x: along, y: y < 0 ? 0 : rows * TILE };
}

/** Whether a building is one of the ones whose inside is made here. */
export function hasVisitRoom(building: BuildingId | null): building is CounterId {
	return building !== null && building in VISIT_ROOMS;
}

/** The inside of one of those buildings: its counter, and the door back to the street. */
export function createVisitRoom(building: CounterId): Room {
	let { counter, rows } = VISIT_ROOMS[building];
	return roomWith(rows, building, [{ kind: "counter", building, ...counter }]);
}

/** Where whoever attends one of those buildings stands, behind the counter. */
export function keeperSpotOf(building: CounterId): Vector {
	return VISIT_ROOMS[building].keeper;
}
