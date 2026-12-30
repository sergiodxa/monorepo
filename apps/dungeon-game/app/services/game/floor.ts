/**
 * Builds the rooms outside the dungeon: the character's own, the inside of each building that trades
 * and, from its own module, the church. The floors of the dungeon, and the measures of every room, are read through here too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Keeper, Room, TradeId, Vector } from "./types";

import { ROOM } from "./world/geometry";

export * from "./world/geometry";
export { createChurch } from "./church";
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
	"#####xxx.xx.xxx#####",
	"#####xx........#####",
	"#####..........#####",
	"#####..........#####",
	"#####x.........#####",
	"####################",
	"####################",
];

/** The home's door to the street, in the middle of its lower wall. */
export const HOME_DOOR: Readonly<Vector> = { x: 160, y: 160 };

/** The character's own room: a bed, the statue of their god, their chest, their bookcase, the showcase of their Collection, and the door to the town. */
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
			{ kind: "bookcase", x: 231, y: 104 },
			{ kind: "showcase", x: 125, y: 104 },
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

/** Where the character reads the notice board of the Guild, at the foot of the wall it hangs on. */
const NOTICE_BOARD: Vector = { x: 64, y: 84 };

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
			...(building === "guild" ? [{ kind: "notice-board" as const, ...NOTICE_BOARD }] : []),
			{ kind: "door", building, ...HOME_DOOR },
		],
		crystals: [],
		visited: true,
	};
}
