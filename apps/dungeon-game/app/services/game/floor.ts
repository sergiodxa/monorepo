/**
 * Builds the rooms the character walks through: their own room, and a floor of the dungeon whose
 * connections, pillars and foes come from the seed, so the same seed always gives the same floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Foe, FoeSpecies, GodId, Keeper, Room, Side, TradeId, Vector } from "./types";

import { CAMP_EVERY, DEPTH, FOE_SHIELD, FOES, STRONG } from "./balance";
import { GODS } from "./types";

/** The side of a tile, in pixels. */
export const TILE = 16;

/** A room's size in tiles: exactly one screen. */
export const ROOM = { columns: 20, rows: 12 } as const;

/** A room's size in pixels. */
export const SCREEN = { width: ROOM.columns * TILE, height: ROOM.rows * TILE } as const;

/** The rooms of the first floor and the most any has, and how wide the grid under them gets. */
const FLOOR = { first: 7, most: 12, smallGrid: 3, grid: 4, smallUntil: 2 } as const;

/** The step each side takes on the floor's grid. */
export const STEPS: Readonly<Record<Side, Vector>> = {
	up: { x: 0, y: -1 },
	down: { x: 0, y: 1 },
	left: { x: -1, y: 0 },
	right: { x: 1, y: 0 },
};

/** The side a door is entered from on the other room. */
export const OPPOSITE: Readonly<Record<Side, Side>> = {
	up: "down",
	down: "up",
	left: "right",
	right: "left",
};

/** The sides in the order the generator tries them, which keeps a seed's floor stable. */
const SIDES: ReadonlyArray<Side> = ["up", "right", "down", "left"];

/** The tiles each door opens in the walls. */
const DOORWAYS: Readonly<Record<Side, ReadonlyArray<readonly [column: number, row: number]>>> = {
	up: [
		[9, 0],
		[10, 0],
		[9, 1],
		[10, 1],
		[9, 2],
		[10, 2],
	],
	down: [
		[9, 11],
		[10, 11],
	],
	left: [
		[0, 6],
		[0, 7],
	],
	right: [
		[19, 6],
		[19, 7],
	],
};

/** Hand-made interiors, 18 by 8 tiles, that leave the way between every pair of doors open. */
const INTERIORS: ReadonlyArray<ReadonlyArray<string>> = [
	[
		"..................",
		"..................",
		"....o........o....",
		"..................",
		"..................",
		"....o........o....",
		"..................",
		"..................",
	],
	[
		"..................",
		"...oo........oo...",
		"..................",
		"..................",
		"..................",
		"..................",
		"...oo........oo...",
		"..................",
	],
	[
		"..................",
		"..................",
		".....oo....oo.....",
		"..................",
		"..................",
		".....oo....oo.....",
		"..................",
		"..................",
	],
	[
		"..................",
		"..o............o..",
		"......o....o......",
		"..................",
		"..................",
		"......o....o......",
		"..o............o..",
		"..................",
	],
];

/** An interior with nothing in the way. */
const OPEN: ReadonlyArray<string> = Array.from({ length: 8 }, () => ".".repeat(18));

/** The tiles of a room: walls all around, the interior, and an opening for each door. */
export function buildTiles(interior: ReadonlyArray<string>, doors: Room["doors"]): string[] {
	let wall = "#".repeat(ROOM.columns);
	let rows = [wall, wall, wall, ...interior.map((row) => `#${row}#`), wall];
	let tiles = rows.map((row) => row.split(""));
	for (let side of SIDES) {
		if (doors[side] === undefined) continue;
		for (let [column, row] of DOORWAYS[side]) tiles[row]![column] = ".";
	}
	return tiles.map((row) => row.join(""));
}

/** A room's size in tiles: a screen, or more in the town. */
export function sizeOf(room: Room): { columns: number; rows: number } {
	return { columns: room.tiles[0]!.length, rows: room.tiles.length };
}

/** Whether a point is inside a wall or a pillar. Past the edge, a doorway stays open. */
export function isSolid(room: Room, x: number, y: number): boolean {
	let { columns, rows } = sizeOf(room);
	let column = Math.min(columns - 1, Math.max(0, Math.floor(x / TILE)));
	let row = Math.min(rows - 1, Math.max(0, Math.floor(y / TILE)));
	return room.tiles[row]![column] !== ".";
}

/** Whether a point is in a doorway, where foes never step. */
export function isDoorway(x: number, y: number): boolean {
	return x < TILE || y < 3 * TILE || x > SCREEN.width - TILE || y > SCREEN.height - TILE;
}

/** Whether nothing solid stands between two points. */
export function isClear(room: Room, from: Vector, to: Vector): boolean {
	let steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 6);
	for (let i = 1; i < steps; i++) {
		let share = i / steps;
		let x = from.x + (to.x - from.x) * share;
		if (isSolid(room, x, from.y + (to.y - from.y) * share)) return false;
	}
	return true;
}

/** What makes a foe different from the rest of its species. */
interface FoeOptions {
	strong?: boolean;
	rare?: boolean;
	/** The floor it is met on, which decides how hard it hits and resists. */
	floor?: number;
}

/** A foe standing where it waits, with its strength and color already decided. */
export function createFoe(
	id: number,
	species: FoeSpecies,
	at: Vector,
	{ strong = false, rare = false, floor = 1 }: FoeOptions = {},
): Foe {
	let deeper = floor - 1;
	let lasts = (1 + deeper * FOE_SHIELD.floor) * (strong ? FOE_SHIELD.strong : 1);
	if (rare) lasts *= FOE_SHIELD.rare;
	let protection = FOES[species].protection * (1 + deeper * DEPTH.protection);
	return {
		id,
		species,
		strong,
		rare,
		might: (strong ? STRONG.power : 1) * (1 + deeper * DEPTH.power),
		shield: species === "guard" ? 1 : null,
		shieldWear: FOE_SHIELD.wear / Math.min(FOE_SHIELD.most, lasts),
		turning: 0,
		x: at.x,
		y: at.y,
		facing: "down",
		action: { kind: "idle", time: 0 },
		stamina: 100,
		armor: { protection: strong ? protection * STRONG.protection : protection, condition: 1 },
		life: strong ? STRONG.wounds : 1,
		burning: 0,
		noticed: 0,
		surprised: false,
		walked: 0,
	};
}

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

/** The character's own room: a bed, the statue of their god, and the door to the town. */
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

/** A room placed on the floor's grid while the generator connects it. */
interface Plot extends Vector {
	doors: Room["doors"];
	depth: number;
}

/** Places rooms next to each other from the entrance until the floor has them all. */
function connect(floor: number, random: SeededRandom): Plot[] {
	let side = floor <= FLOOR.smallUntil ? FLOOR.smallGrid : FLOOR.grid;
	let count = Math.min(FLOOR.most, FLOOR.first + floor - 1);
	let plots: Plot[] = [{ x: 1, y: side - 1, doors: {}, depth: 0 }];
	while (plots.length < count) {
		let from = random.int(0, plots.length - 1);
		let way = random.pick(SIDES);
		let x = plots[from]!.x + STEPS[way].x;
		let y = plots[from]!.y + STEPS[way].y;
		let inside = x >= 0 && y >= 0 && x < side && y < side;
		if (!inside || plots.some((plot) => plot.x === x && plot.y === y)) continue;
		plots[from]!.doors[way] = plots.length;
		plots.push({ x, y, doors: { [OPPOSITE[way]]: from }, depth: plots[from]!.depth + 1 });
	}
	return plots;
}

/** The space kept around each spot already taken, in pixels. */
const SPACING = 40;

/**
 * A free spot to stand on, away from every door so nobody waits on top of one. The space around the
 * spots already taken shrinks with each try, so a crowded room always finds one.
 */
function findSpot(tiles: string[], taken: ReadonlyArray<Vector>, random: SeededRandom): Vector {
	for (let tries = 0; ; tries++) {
		let column = random.int(3, ROOM.columns - 4);
		let row = random.int(4, ROOM.rows - 3);
		let spot = { x: column * TILE + 8, y: row * TILE + 12 };
		let nearMiddle = Math.abs(column - 9.5) < 2 && (row < 6 || row > 8);
		let space = SPACING - Math.floor(tries / 40);
		let crowded = taken.some((other) => Math.hypot(other.x - spot.x, other.y - spot.y) < space);
		if (tiles[row]![column] === "." && !nearMiddle && !crowded) return spot;
	}
}

/** A group that waits together, and the first floor it is met on. */
interface Party {
	from: number;
	species: ReadonlyArray<FoeSpecies>;
}

/** The groups, so each floor down brings a new way of being attacked. */
const PARTIES: ReadonlyArray<Party> = [
	{ from: 1, species: ["skeleton"] },
	{ from: 1, species: ["skeleton", "skeleton"] },
	{ from: 1, species: ["skeleton", "archer"] },
	{ from: 2, species: ["bat", "bat", "bat"] },
	{ from: 3, species: ["guard"] },
	{ from: 3, species: ["skeleton", "bat", "bat"] },
	{ from: 4, species: ["guard", "archer"] },
	{ from: 4, species: ["skeleton", "archer", "archer"] },
	{ from: 5, species: ["bat", "bat", "bat", "bat"] },
	{ from: 5, species: ["guard", "skeleton", "skeleton"] },
	{ from: 7, species: ["guard", "guard", "archer"] },
	{ from: 7, species: ["guard", "bat", "bat", "archer"] },
];

/** How many of the latest groups a floor chooses from, so the first ones fade away. */
const PARTIES_AT_ONCE = 7;

/** The groups a floor chooses from. */
function partiesOf(floor: number): ReadonlyArray<Party> {
	return PARTIES.filter((party) => party.from <= floor).slice(-PARTIES_AT_ONCE);
}

/** The species that can wait on a floor, each once. */
export function speciesAt(floor: number): FoeSpecies[] {
	return [...new Set(partiesOf(floor).flatMap(({ species }) => species))];
}

/** The foes of a room: small groups next to the entrance, and a strong leader at the far end. */
function populate(
	plot: Plot,
	{
		floor,
		last,
		random,
		tiles,
	}: { floor: number; last: boolean; random: SeededRandom; tiles: string[] },
): Foe[] {
	if (plot.depth === 0) return [];
	let known = partiesOf(floor);
	let small = known.filter((party) => party.species.length <= 2);
	let { species } = random.pick(plot.depth === 1 && small.length > 0 ? small : known);
	let taken: Vector[] = last ? Object.values(BESIDE) : [];
	return species.map((name, index) => {
		let spot = findSpot(tiles, taken, random);
		taken.push(spot);
		let chance = 0.1 + floor * DEPTH.strong;
		let strong = last ? index === 0 : plot.depth >= 2 && random.bool(chance);
		return createFoe(index + 1, name, spot, { floor, strong, rare: random.bool(0.06) });
	});
}

/** Where the stairs and the passage stand, on opposite sides of the rooms that hold them. */
export const LANDINGS = { left: { x: 56, y: 76 }, right: { x: 264, y: 76 } } as const;

/** Where the character stands after coming out of stairs or a passage; no foe waits there. */
export const BESIDE = { left: { x: 80, y: 90 }, right: { x: 240, y: 90 } } as const;

/** The interior of a camp: an open room with solid ground under its fire. */
const CAMP_INTERIOR: ReadonlyArray<string> = OPEN.map((row, index) =>
	index === 5 ? `${".".repeat(8)}xx${".".repeat(8)}` : row,
);

/** Whether a floor opens on a camp. */
export function hasCamp(floor: number): boolean {
	return floor % CAMP_EVERY === 0;
}

/**
 * A floor of a playthrough. The seed decides its rooms for good, and the day decides who waits in
 * them. The first room holds the stairs up, and the furthest one the stairs down and the passage back.
 */
export function createFloor(
	seed: number,
	{ day = 1, floor = 1 }: { day?: number; floor?: number } = {},
): Room[] {
	let random = createRandom(seed).derive(`floor-${floor}`);
	let foes = createRandom(seed).derive(`foes-${floor}-${day}`);
	let plots = connect(floor, random);
	let deepest = Math.max(...plots.map((plot) => plot.depth));
	let end = plots.findIndex((plot) => plot.depth === deepest);
	return plots.map((plot, id) => {
		let interior = random.pick(INTERIORS);
		let fixtures: Room["fixtures"] = [];
		if (id === end) {
			interior = OPEN;
			fixtures.push(
				{ kind: "stairs-down", ...LANDINGS.right },
				{ kind: "passage", ...LANDINGS.left },
			);
		}
		if (id === 0) {
			interior = hasCamp(floor) ? CAMP_INTERIOR : OPEN;
			fixtures.push({ kind: "stairs-up", ...LANDINGS.left });
			if (hasCamp(floor)) fixtures.push({ kind: "campfire", x: 160, y: 143 });
		}
		let tiles = buildTiles(interior, plot.doors);
		return {
			id,
			at: { x: plot.x, y: plot.y },
			tiles,
			doors: plot.doors,
			depth: plot.depth,
			foes: populate(plot, { floor, last: id === end, tiles, random: foes }),
			fixtures,
			crystals: [],
			visited: id === 0,
		};
	});
}
