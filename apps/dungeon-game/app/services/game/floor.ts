/**
 * Builds the rooms outside the dungeon: the character's own, the inside of each building that trades
 * and the church. The floors of the dungeon, and the measures of every room, are read through here too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId, Keeper, Room, TradeId, Vector } from "./types";

import { GODS } from "./types";
import { ROOM } from "./world/geometry";

export * from "./world/geometry";
export { arrivalOn, createFloor, endOf } from "./world/dungeon";
export { createFoe } from "./foes/create";
export { speciesAt } from "./world/groups";
export { hasCamp } from "./world/strata";

/** The character's room: a small one, with solid ground under its furniture. */
const HOME_TILES: ReadonlyArray<string> = [
	"####################",
	"####################",
	"####################",
	"####################",
	"####################",
	"#####xx..xx.xxx#####",
	"#####xx........#####",
	"#####..........#####",
	"#####..........#####",
	"#####x.........#####",
	"####################",
	"####################",
];

/** The home's door to the street, in the middle of its lower wall. */
export const HOME_DOOR: Readonly<Vector> = { x: 160, y: 160 };

/** The character's own room: a bed, the statue of their god, their chest, and the door to the town. */
export function createHome(): Room {
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: [...HOME_TILES],
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [
			{ kind: "bed", x: 98, y: 108 },
			{ kind: "statue", x: 160, y: 99 },
			{ kind: "chest", x: 203, y: 104 },
			{ kind: "door", building: "home", ...HOME_DOOR },
		],
		crystals: [],
		visited: true,
	};
}

/** The inside of a building that trades. */
interface Interior {
	/** Its rows of tiles between the upper and the lower walls. */
	rows: ReadonlyArray<string>;
	/** Where the character uses the counter. */
	counter: Vector;
	/** Where the keeper stands, behind it. */
	keeper: Vector;
}

/** The buildings that trade, one screen each, with solid ground behind the counter. */
const TRADE_INTERIORS: Readonly<Record<TradeId, Interior>> = {
	guild: {
		rows: [
			"###xx.xxxxxxxx.xx###",
			"###...xxxxxxxx...###",
			"###...xxxxxxxx...###",
			"###..............###",
			"###xx..........xx###",
			"###xx..........xx###",
		],
		counter: { x: 160, y: 104 },
		keeper: { x: 160, y: 90 },
	},
	smith: {
		rows: [
			"####xxxxxx.xxxxx####",
			"####xxxxxx.....x####",
			"####xxxxxx......####",
			"####.......xx...####",
			"####...........x####",
			"####x..........x####",
		],
		counter: { x: 112, y: 104 },
		keeper: { x: 112, y: 90 },
	},
	shop: {
		rows: [
			"#####xxxxxxxxxx#####",
			"#####xxxxxxxxxx#####",
			"#####xxxxxxxxxx#####",
			"#####..........#####",
			"#####x........x#####",
			"#####x........x#####",
		],
		counter: { x: 160, y: 104 },
		keeper: { x: 160, y: 90 },
	},
};

/** The keeper of a building, behind the counter. */
export function createKeeper(building: TradeId): Keeper {
	return { id: `keeper-${building}`, ...TRADE_INTERIORS[building].keeper };
}

/** The inside of a building that trades: its counter, and the door back to the street. */
export function createInterior(building: TradeId): Room {
	let { counter, rows } = TRADE_INTERIORS[building];
	let wall = "#".repeat(ROOM.columns);
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: [wall, wall, wall, wall, ...rows, wall, wall],
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [
			{ kind: "counter", building, ...counter },
			{ kind: "door", building, ...HOME_DOOR },
		],
		crystals: [],
		visited: true,
	};
}

/**
 * The inside of the church, as wide as a screen: solid ground under the altars and the candles
 * between them, then two rows of pews on each side of the aisle.
 */
const CHURCH_TILES: ReadonlyArray<string> = [
	"####################",
	"####################",
	"####################",
	"####################",
	"#..xx..x.xx.x..xx..#",
	"#..................#",
	"#..................#",
	"#..xxxxx....xxxxx..#",
	"#..................#",
	"#..xxxxx....xxxxx..#",
	"####################",
	"####################",
];

/** Where the altar of each god stands, far enough apart that only one is ever within reach. */
const ALTARS: Readonly<Record<GodId, Vector>> = {
	tyr: { x: 64, y: 80 },
	neith: { x: 160, y: 80 },
	kagutsuchi: { x: 256, y: 80 },
};

/** The inside of the church: an altar for each god, and the door back to the street. */
export function createChurch(): Room {
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: [...CHURCH_TILES],
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [
			...GODS.map((god) => ({ kind: "altar" as const, god, ...ALTARS[god] })),
			{ kind: "door", building: "church", ...HOME_DOOR },
		],
		crystals: [],
		visited: true,
	};
}
