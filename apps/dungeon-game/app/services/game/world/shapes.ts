/**
 * The outlines a room can have besides a rectangle: cut at its corners, round, bent, long and narrow, with
 * niches or around a block of rock. Each one is cut out of a room of any size, so a shape works in small
 * rooms and in the ones of several screens, and one that would draw or walk badly is told apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { StyleId } from "./types";

import { SHAPES } from "./balance";

/** The outlines a room can have besides a rectangle. */
export const SHAPE_IDS = [
	"bitten",
	"round",
	"ell",
	"narrow",
	"cross",
	"niches",
	"tee",
	"zigzag",
	"ring",
	"hourglass",
	"octagon",
	"small",
] as const;

/** One of the outlines. */
export type ShapeId = (typeof SHAPE_IDS)[number];

/** The outlines each style prefers, the ones its places would have been dug, grown or built with. */
export const PREFERRED: Readonly<Record<StyleId, ReadonlyArray<ShapeId>>> = {
	caves: ["round", "bitten", "zigzag", "niches"],
	burrow: ["round", "small", "narrow"],
	catacombs: ["niches", "cross", "narrow"],
	mine: ["narrow", "ell", "tee", "zigzag"],
	labyrinth: ["ell", "zigzag", "ring", "tee"],
	forest: ["bitten", "round", "zigzag"],
	garden: ["ring", "octagon", "cross"],
	marsh: ["round", "bitten"],
	aerie: ["round", "cross", "octagon"],
	loom: ["round", "niches", "hourglass"],
	ruins: ["cross", "bitten", "ell"],
	swamp: ["bitten", "round", "zigzag"],
	temple: ["cross", "ring", "niches", "octagon"],
	serpents: ["zigzag", "round", "hourglass"],
	reef: ["round", "bitten", "hourglass"],
	forge: ["ell", "tee", "octagon"],
	fortress: ["octagon", "cross", "ring", "niches"],
	rivers: ["zigzag", "narrow", "bitten"],
	gate: ["cross", "tee", "octagon"],
	bronze: ["octagon", "ring", "cross"],
	frozen: ["round", "bitten", "niches"],
	castle: ["cross", "tee", "niches", "ring"],
	crypt: ["cross", "niches", "narrow"],
	mountain: ["bitten", "zigzag", "ell"],
	lair: ["round", "hourglass"],
	dragons: ["round", "octagon", "hourglass"],
};

/** The inside of a room while an outline is cut out of it. */
class Rock {
	readonly #rows: string[][];

	/** Starts from a whole rectangle of floor. */
	constructor(
		readonly width: number,
		readonly height: number,
	) {
		this.#rows = Array.from({ length: height }, () => Array.from({ length: width }, () => "."));
	}

	/** Fills a rectangle with rock, whatever part of it is inside. */
	fill(x: number, y: number, width: number, height: number): void {
		for (let row of this.#rows.slice(Math.max(0, y), Math.max(0, y + height))) {
			row.fill("#", Math.max(0, x), Math.max(0, x + width));
		}
	}

	/** Fills one of the corners, counted clockwise from the upper left. */
	corner(index: number, width: number, height: number): void {
		let isRight = index === 1 || index === 2;
		let isLow = index >= 2;
		this.fill(isRight ? this.width - width : 0, isLow ? this.height - height : 0, width, height);
	}

	/** Leaves floor only in a rectangle. */
	keep(x: number, y: number, width: number, height: number): void {
		this.fill(0, 0, this.width, y);
		this.fill(0, y + height, this.width, this.height);
		this.fill(0, 0, x, this.height);
		this.fill(x + width, 0, this.width, this.height);
	}

	/** The rows, as a room reads them. */
	rows(): string[] {
		return this.#rows.map((row) => row.join(""));
	}
}

/** A share of a length between two, in whole tiles. */
function shareOf(length: number, least: number, most: number, random: SeededRandom): number {
	return Math.round(length * random.float(least, most));
}

/** Fills a corner in two steps, the way a slope looks in tiles. */
function slope(rock: Rock, index: number, width: number, height: number): void {
	rock.corner(index, width, Math.floor(height / 2));
	rock.corner(index, Math.floor(width / 2), height);
}

/** How each outline is cut. */
const CUTS: Readonly<Record<ShapeId, (rock: Rock, random: SeededRandom) => void>> = {
	bitten(rock, random) {
		for (let index of random.shuffle([0, 1, 2, 3]).slice(0, random.int(1, 3))) {
			let width = shareOf(rock.width, 0.2, 0.36, random);
			slope(rock, index, width, shareOf(rock.height, 0.25, 0.5, random));
		}
	},
	round(rock) {
		let { height, width } = rock;
		for (let row = 0; row < height; row++) {
			let away = ((row + 0.5) / height) * 2 - 1;
			let inset = Math.round((width / 2) * (1 - Math.sqrt(1 - away * away * 0.88)));
			rock.fill(0, row, inset, 1);
			rock.fill(width - inset, row, inset, 1);
		}
	},
	ell(rock, random) {
		let width = shareOf(rock.width, 0.4, 0.58, random);
		rock.corner(random.int(0, 3), width, shareOf(rock.height, 0.4, 0.5, random));
	},
	narrow(rock, random) {
		let isLying = rock.width >= rock.height * 1.5 ? random.bool(0.75) : random.bool(0.25);
		if (isLying) {
			let height = random.int(3, 4);
			let above = random.int(0, rock.height - height);
			rock.keep(0, above, rock.width, height);
			return;
		}
		let width = random.int(5, 7);
		rock.keep(random.int(3, rock.width - width - 3), 0, width, rock.height);
	},
	cross(rock, random) {
		let width = shareOf(rock.width, 0.22, 0.34, random);
		let height = shareOf(rock.height, 0.25, 0.32, random);
		for (let index of [0, 1, 2, 3]) rock.corner(index, width, height);
	},
	niches(rock, random) {
		let depth = 2;
		let isTop = random.bool(0.7);
		let y = isTop ? 0 : rock.height - depth;
		let [wide, apart] = [random.int(2, 4), random.int(3, 4)];
		let start = random.int(1, apart);
		rock.fill(0, y, start, depth);
		for (let x = start + wide; x < rock.width; x += wide + apart) {
			let isLast = x + apart + wide > rock.width;
			rock.fill(x, y, isLast ? rock.width : apart, depth);
			if (isLast) break;
		}
	},
	tee(rock, random) {
		let width = shareOf(rock.width, 0.26, 0.36, random);
		let height = shareOf(rock.height, 0.4, 0.55, random);
		for (let index of random.bool() ? [0, 1] : [2, 3]) rock.corner(index, width, height);
	},
	zigzag(rock, random) {
		let width = shareOf(rock.width, 0.38, 0.5, random);
		let height = shareOf(rock.height, 0.33, 0.42, random);
		let first = random.int(0, 1);
		rock.corner(first, width, height);
		rock.corner(first + 2, width, height);
	},
	ring(rock, random) {
		let width = shareOf(rock.width, 0.24, 0.4, random);
		let height = Math.max(3, rock.height - 2 * random.int(2, rock.height > 8 ? 5 : 2));
		let x = Math.round((rock.width - width) / 2);
		rock.fill(x, Math.floor((rock.height - height) / 2), width, height);
	},
	hourglass(rock, random) {
		let width = shareOf(rock.width, 0.28, 0.42, random);
		let height = shareOf(rock.height, 0.22, 0.34, random);
		let x = Math.round((rock.width - width) / 2);
		rock.fill(x, 0, width, height);
		rock.fill(x, rock.height - height, width, height);
	},
	octagon(rock) {
		let width = Math.round(rock.width * 0.24);
		for (let index of [0, 1, 2, 3]) slope(rock, index, width, Math.round(rock.height * 0.26));
	},
	small(rock, random) {
		let width = Math.min(rock.width, random.int(7, 11));
		let height = Math.min(rock.height, random.int(4, 6));
		let x = random.int(2, rock.width - width - 2);
		rock.keep(x, random.int(0, rock.height - height), width, height);
	},
};

/** The inside of a room of a size with an outline cut out of it. */
export function cut(
	shape: ShapeId,
	{ height, width }: { width: number; height: number },
	random: SeededRandom,
): string[] {
	let rock = new Rock(width, height);
	CUTS[shape](rock, random);
	return rock.rows();
}

/** An outline for a room of a style, or null for the plain rectangle many of them keep. */
export function pickShape(style: StyleId, random: SeededRandom): ShapeId | null {
	if (random.bool(SHAPES.plain)) return null;
	if (random.bool(SHAPES.small)) return "small";
	return random.pick(random.bool(SHAPES.preferred) ? PREFERRED[style] : SHAPE_IDS);
}

/** The lengths of the stretches of rock between two of floor along a line of tiles. */
function gapsOf(line: string): number[] {
	return [...line.matchAll(/(?<=[^#])#+(?=[^#])/g)].map(([rock]) => rock.length);
}

/** Whether every stretch of rock is thick enough to be drawn as a wall with floor on both sides. */
function hasThickWalls(tiles: ReadonlyArray<string>): boolean {
	let columns = Array.from(tiles[0]!, (_, column) => tiles.map((row) => row[column]).join(""));
	return (
		tiles.every((row) => gapsOf(row).every((gap) => gap >= SHAPES.wall.wide)) &&
		columns.every((column) => gapsOf(column).every((gap) => gap >= SHAPES.wall.high))
	);
}

/** Whether every way is two tiles wide at least, and no two pieces of floor or of rock touch only by a corner. */
function hasWideWays(tiles: ReadonlyArray<string>): boolean {
	let columns = tiles[0]!.length;
	/** For each square of four tiles by its upper left one, whether all of it is floor. */
	let wide = new Set<number>();
	for (let row = 0; row < tiles.length - 1; row++) {
		let [line, next] = [tiles[row]!, tiles[row + 1]!];
		for (let column = 0; column < columns - 1; column++) {
			let here = line[column] !== "#";
			let right = line[column + 1] !== "#";
			let below = next[column] !== "#";
			let across = next[column + 1] !== "#";
			if (here === across && right === below && here !== right) return false;
			if (here && right && below && across) wide.add(row * columns + column);
		}
	}
	return tiles.every((line, row) =>
		[...line.matchAll(/[^#]/g)].every(({ index }) => {
			let at = row * columns + index;
			return (
				wide.has(at) || wide.has(at - 1) || wide.has(at - columns) || wide.has(at - columns - 1)
			);
		}),
	);
}

/** Whether all the floor of a room is one piece. */
function isWhole(tiles: ReadonlyArray<string>): boolean {
	let columns = tiles[0]!.length;
	let line = tiles.join("");
	let first = line.search(/[^#]/);
	let reached = new Set([first]);
	for (let at of reached) {
		let beside = [at - columns, at + columns];
		if (at % columns > 0) beside.push(at - 1);
		if (at % columns < columns - 1) beside.push(at + 1);
		for (let next of beside) {
			if (line[next] !== undefined && line[next] !== "#") reached.add(next);
		}
	}
	return reached.size === line.replaceAll("#", "").length;
}

/** The tiles away from the walls and from the doors above and below, where a group finds a place to wait. */
function roomIn(tiles: ReadonlyArray<string>): number {
	return tiles
		.slice(4, -2)
		.map((row, index) => {
			let isByDoor = index < 2 || index > 4;
			return isByDoor ? row.slice(3, 8) + row.slice(12, -3) : row.slice(3, -3);
		})
		.join("")
		.replaceAll(/[^.]/g, "").length;
}

/**
 * Whether the outline of a room, with its doors already open, can be drawn and walked: walls thick enough for
 * their face, ways two tiles wide, all of it one piece, and space for a group to wait in.
 */
export function isSound(tiles: ReadonlyArray<string>): boolean {
	return (
		hasThickWalls(tiles) &&
		hasWideWays(tiles) &&
		isWhole(tiles) &&
		roomIn(tiles) >= SHAPES.leastRoom
	);
}
