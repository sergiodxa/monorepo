/**
 * The veins of crystal that run through the far walls of the dungeon: the same lilac crystal in every place,
 * thin and long inside the stone, so it reads as part of the wall and never as something to pick up. Each has
 * a drawing asleep, which joins the wall, and one awake, which shows as strongly as the crystal glows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

import { TILE } from "~/app/services/game/floor";

import type { Layout, Placement } from "../layout";
import type { Palette } from "../sprite";
import type { Family } from "../tileset";

import { grain, Sketch, TILE as CELL } from "../sketch";
import { familyOf } from "../tileset";

/** The rows of a vein, which takes the whole height of the far wall. */
const ROWS = 2;

/** How many tiles wide a vein can be, the first that fits a wall first: narrow ones are for a wall cut by doors or rock. */
const WIDTHS = [3, 2, 1] as const;

/** A width of the veins, in tiles. */
type Width = (typeof WIDTHS)[number];

/** The outline and three tones of the crystal, asleep in capitals and awake in digits. */
const COLORS: Palette = {
	O: "#14101cb0",
	A: "#8474a8",
	B: "#5e4f84",
	C: "#42365f",
	1: "#f6eaff",
	2: "#c996ff",
	3: "#8e58e0",
};

/** The tones of the crystal awake, by the ones it has asleep. */
const AWAKE: Readonly<Record<string, string>> = { A: "1", B: "2", C: "3" };

/** A stretch of crystal between two points, as wide as told at each end, in pixels of the drawing. */
type Shard = readonly [x: number, y: number, thick: number, toX: number, toY: number, thin: number];

/** A facet: a long crystal, widest near its foot and with a point at each end. */
function facet(
	[x, y]: readonly [number, number],
	thick: number,
	tip: readonly [number, number],
	foot: readonly [number, number],
): Shard[] {
	return [
		[x, y, thick, x + tip[0], y + tip[1], 0.3],
		[x, y, thick, x + foot[0], y + foot[1], 0.8],
	];
}

/** The veins, each a thin seam along the wall with facets that grow out of it in small groups. */
const WIDE: ReadonlyArray<ReadonlyArray<Shard>> = [
	[
		[6, 45, 0.3, 28, 41, 1],
		[28, 41, 1, 52, 44, 1],
		[52, 44, 1, 90, 34, 0.3],
		...facet([20, 40], 2.6, [-5, -9], [2, 5]),
		...facet([33, 36], 4.4, [-3, -17], [1, 8]),
		...facet([42, 38], 3.4, [7, -13], [-2, 7]),
		...facet([64, 38], 3.8, [4, -14], [-2, 7]),
		...facet([72, 37], 2.6, [8, -7], [-4, 4]),
	],
	[
		[6, 36, 0.3, 30, 42, 1],
		[30, 42, 1, 60, 38, 1],
		[60, 38, 1, 90, 45, 0.3],
		...facet([24, 37], 3.6, [-6, -13], [2, 6]),
		...facet([32, 39], 2.6, [2, -10], [0, 5]),
		...facet([54, 34], 4.6, [1, -18], [0, 8]),
		...facet([63, 36], 3.4, [8, -11], [-3, 6]),
		...facet([46, 38], 2.6, [-7, -9], [3, 4]),
	],
	[
		[8, 42, 0.3, 40, 37, 1],
		[40, 37, 1, 66, 43, 1],
		[66, 43, 1, 88, 40, 0.3],
		...facet([28, 36], 3.2, [-4, -12], [1, 6]),
		...facet([36, 34], 4, [4, -15], [-1, 7]),
		...facet([60, 37], 4.4, [-4, -16], [1, 8]),
		...facet([69, 39], 3.2, [6, -12], [-2, 6]),
		...facet([77, 41], 2.2, [7, -5], [-3, 3]),
	],
];

/** The veins of every width, with the thinner ones as shorter seams with fewer facets. */
const VEINS: Readonly<Record<Width, ReadonlyArray<ReadonlyArray<Shard>>>> = {
	3: WIDE,
	2: [
		[
			[5, 44, 0.3, 30, 40, 1],
			[30, 40, 1, 59, 43, 0.3],
			...facet([20, 39], 2.8, [-5, -10], [2, 5]),
			...facet([30, 35], 4.4, [-2, -17], [1, 8]),
			...facet([39, 37], 3.4, [6, -12], [-2, 7]),
		],
		[
			[5, 38, 0.3, 34, 42, 1],
			[34, 42, 1, 59, 37, 0.3],
			...facet([25, 38], 3.4, [-6, -12], [2, 6]),
			...facet([36, 35], 4.4, [2, -17], [-1, 8]),
			...facet([45, 39], 2.6, [6, -8], [-3, 4]),
		],
	],
	1: [
		[
			[3, 43, 0.3, 29, 40, 0.3],
			...facet([12, 38], 2.8, [-4, -10], [2, 5]),
			...facet([19, 35], 3.8, [2, -16], [-1, 8]),
		],
		[
			[3, 39, 0.3, 29, 43, 0.3],
			...facet([13, 35], 3.8, [-2, -16], [1, 8]),
			...facet([20, 39], 2.8, [4, -10], [-2, 5]),
		],
	],
};

/** How far inside a shard a point is, past 0 outside it, and on which side of its ridge. */
function within([x, y, thick, toX, toY, thin]: Shard, at: Vector): { past: number; side: number } {
	let [along, across] = [toX - x, toY - y];
	let length = along * along + across * across;
	let share = Math.min(1, Math.max(0, ((at.x - x) * along + (at.y - y) * across) / length));
	let [offX, offY] = [at.x - x - along * share, at.y - y - across * share];
	return { past: Math.hypot(offX, offY) - thick - (thin - thick) * share, side: offX + offY };
}

/** Draws a vein asleep: a pale ridge, a lit side, a shaded one and a soft edge in the stone. */
function drawVein(shards: ReadonlyArray<Shard>, width: Width): Sketch {
	return new Sketch(CELL * ROWS, CELL * width).each((x, y) => {
		let nearest = { past: Infinity, side: 0 };
		for (let shard of shards) {
			let one = within(shard, { x, y });
			if (one.past < nearest.past) nearest = one;
		}
		let { past, side } = nearest;
		if (past > 1.2) return null;
		if (past > 0.2) return "O";
		if (past < -1 && Math.abs(side) < 1) return "A";
		return side < 0 ? "B" : "C";
	});
}

/** Draws every vein, asleep and awake. */
function drawCrystal(): Family {
	let tiles: Record<string, string[]> = {};
	for (let width of WIDTHS) {
		for (let [index, shards] of VEINS[width].entries()) {
			let asleep = drawVein(shards, width);
			let awake = new Sketch(asleep.height, asleep.width);
			let keys = asleep.grid();
			awake.each((x, y) => AWAKE[keys[y]![x]!] ?? null);
			let name = `crystal-${width}-${index}`;
			Object.assign(tiles, asleep.cut(name), awake.cut(`${name}-awake`));
		}
	}
	return familyOf(tiles, COLORS);
}

/** Every vein, the same in all the places, so it is drawn once. */
export const CRYSTAL_TILES: Family = drawCrystal();

/** A vein in the wall of a room. */
export interface CrystalPlace {
	/** Its corners, in units of the room. */
	from: Vector;
	to: Vector;
	asleep: ReadonlyArray<Placement>;
	awake: Placement[];
}

/** The tiles of one of the drawings, from its upper left corner. The empty ones of its drawing are left out. */
function layTiles(name: string, from: Vector, width: Width): Placement[] {
	return Array.from({ length: width * ROWS }, (_, index) => {
		let [column, row] = [index % width, Math.floor(index / width)];
		return {
			tile: `${name}-${column}-${row}`,
			x: from.x + column * TILE,
			y: from.y + row * TILE,
		};
	}).filter(({ tile }) => NAMES.has(tile));
}

/** The tiles the drawings have. */
const NAMES: ReadonlySet<string> = new Set(CRYSTAL_TILES.frames);

/** The kinds of room whose far wall is taken by what people or lords put on it. */
const COVERED: ReadonlyArray<RoomWorld["kind"]> = ["safe", "city", "hall", "sanctuary", "lair"];

/** How far from its place a vein may move to find plain wall, in tiles. */
const NEAR = 2;

/** The lower half of any piece of far wall that is not the frame of a doorway. */
const FACE = /^(face-\d+|niche|post)-lower$/;

/**
 * Where the veins of a room are: at the places the rules give it, and at one more of its own in a room they
 * leave without any. Each needs three pieces of far wall side by side, plain ones before a post or a niche. Where
 * doors or rock leave no stretch that long, the room gets one as wide as its wall allows.
 */
export function crystalsOf(
	{ id, world }: Pick<Room, "id"> & { world: RoomWorld },
	{ ground }: Pick<Layout, "ground">,
	seed: number,
): CrystalPlace[] {
	if (COVERED.includes(world.kind)) return [];
	let faces = ground.filter(({ tile }) => FACE.test(tile));
	let walls = new Set(faces.map(({ x, y }) => `${x},${y}`));
	let plain = new Set(
		faces.filter(({ tile }) => tile.startsWith("face")).map(({ x, y }) => `${x},${y}`),
	);
	let spotsOf = (width: Width) => {
		let sides = Array.from({ length: width }, (_, index) => index - (width >> 1));
		let fits = (wall: ReadonlySet<string>, { x, y }: Vector) =>
			sides.every((side) => wall.has(`${x + side * TILE},${y}`));
		let spots = faces.filter((spot) => fits(walls, spot));
		return { spots, clear: spots.filter((spot) => fits(plain, spot)) };
	};
	let width = WIDTHS.find((one) => spotsOf(one).spots.length > 0) ?? 1;
	let { clear, spots } = spotsOf(width);
	let chosen: Vector[] = [];
	let isApart = ({ x, y }: Vector) =>
		chosen.every((one) => Math.abs(one.x - x) >= width * TILE || one.y !== y);
	for (let vein of world.veins) {
		let farOf = ({ x, y }: Vector) => Math.hypot(x + TILE / 2 - vein.x, y - vein.y);
		let isNear = (spot: Vector) =>
			isApart(spot) && Math.abs(spot.x + TILE / 2 - vein.x) <= TILE * NEAR;
		let near = [clear, spots]
			.map((some) => some.filter(isNear).sort((one, other) => farOf(one) - farOf(other))[0])
			.find((spot) => spot !== undefined);
		if (near !== undefined) chosen.push(near);
	}
	let free = clear.length > 0 ? clear : spots;
	if (chosen.length === 0 && free.length > 0) {
		chosen.push(free[Math.floor(grain(id, seed % 9973, 311) * free.length)]!);
	}
	return chosen.map(({ x, y }) => {
		let from = { x: x - (width >> 1) * TILE, y: y - TILE };
		let name = `crystal-${width}-${Math.floor(grain(x, y + id, 312) * VEINS[width].length)}`;
		return {
			from,
			to: { x: from.x + width * TILE, y: from.y + ROWS * TILE },
			asleep: layTiles(name, from, width),
			awake: layTiles(`${name}-awake`, from, width),
		};
	});
}

/** Whether something of a wall is where a vein of crystal runs, which takes its place. */
export function isUnder({ x, y }: Vector, crystals: ReadonlyArray<CrystalPlace>): boolean {
	return crystals.some(({ from, to }) => x >= from.x && x < to.x && y >= from.y && y < to.y);
}
