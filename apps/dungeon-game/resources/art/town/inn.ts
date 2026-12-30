/**
 * The inn of the adventurers at each of its stages: closed with boards, under repair behind a scaffold,
 * open, and full of light. The walls and the roof are the same ones all along, so it is always the same
 * house that gets better.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InnStage } from "~/app/services/game/inn";
import type { Building, Vector } from "~/app/services/game/types";

import type { Grid } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";

import type { Front, Stand, Style } from "./build";

import { layChimney, layGable, laySlope, layWall, Stack } from "./build";
import { outline } from "./props";

/** What the inn is made of. */
const STYLE: Style = {
	wall: "stone",
	upper: "timber",
	roof: "red",
	front: "slope",
	height: 3,
};

/** The keys of old wood and of wood just cut, from light to dark. */
const WOOD = { old: ["E", "F", "G"], fresh: ["e", "f", "h"] } as const;

/** A plank nailed across something, which drops some pixels from its left end to its right one. */
function nail(
	sketch: Sketch,
	from: Vector,
	columns: number,
	drop: number,
	wood: keyof typeof WOOD = "old",
): Sketch {
	let [light, body, dark] = WOOD[wood];
	for (let x = 0; x < columns; x++) {
		let y = from.y + Math.round((x / (columns - 1)) * drop);
		let isEnd = x === 0 || x === columns - 1;
		sketch.fill(from.x + x, y - 1, 1, 7, "0");
		if (!isEnd) sketch.fill(from.x + x, y, 1, 5, body).fill(from.x + x, y, 1, 1, light);
		if (!isEnd) sketch.fill(from.x + x, y + 4, 1, 1, dark);
		if (x === 3 || x === columns - 4) sketch.fill(from.x + x, y + 2, 1, 1, "8");
	}
	return sketch;
}

/** A window with nobody behind it: dark glass with a hole in it, and two planks across. */
function drawBoarded(): string[] {
	let sketch = new Sketch().fill(6, 3, 20, 20, "0").fill(7, 4, 18, 18, "G").fill(8, 5, 16, 16, "0");
	sketch.each((x, y) => {
		if (x < 9 || x > 22 || y < 6 || y > 19) return null;
		return grain(x >> 2, y >> 2, 301) < 0.3 ? "8" : "9";
	});
	nail(sketch, { x: 3, y: 6 }, 26, 3);
	return nail(sketch, { x: 4, y: 16 }, 25, -3).tile();
}

/** The door behind three planks. */
function drawBoardedDoor(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE).fill(2, 13, 28, 49, "0").fill(3, 14, 26, 47, "V");
	sketch.fill(3, 14, 26, 1, "U").fill(6, 17, 20, 44, "0");
	for (let x of [7, 13, 19]) {
		sketch.fill(x, 18, 6, 43, "G").fill(x + 5, 18, 1, 43, "H");
	}
	nail(sketch, { x: 1, y: 23 }, 30, 5);
	nail(sketch, { x: 1, y: 40 }, 30, -5);
	nail(sketch, { x: 2, y: 47 }, 28, 3);
	return sketch.fill(1, 60, 30, 3, "V").fill(1, 60, 30, 1, "U").fill(0, 63, TILE, 1, "0");
}

/** The door wide open, with the light of the common room behind it. */
function drawOpenDoor(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE).fill(2, 13, 28, 49, "0").fill(3, 14, 26, 47, "V");
	sketch.fill(3, 14, 26, 1, "U").fill(3, 14, 1, 47, "U").fill(28, 14, 1, 47, "X");
	sketch.fill(6, 17, 20, 44, "0");
	sketch.each((x, y) => {
		if (x < 7 || x > 24 || y < 18 || y > 59) return null;
		if (y > 51) return (x + y) % 7 === 0 ? "w" : "h";
		if (y > 41 && x > 13) return y < 44 ? "E" : "G";
		return band(
			Math.hypot(x - 17, y - 32) + grain(x >> 1, y >> 1, 302) * 3,
			[
				[7, "u"],
				[14, "v"],
			],
			"w",
		);
	});
	sketch.fill(19, 37, 3, 5, "0").fill(20, 38, 1, 3, "A");
	for (let x of [7, 9]) sketch.fill(x, 18, 2, 43, x === 7 ? "E" : "F");
	sketch.fill(11, 18, 1, 43, "0").fill(9, 38, 1, 3, "u");
	return sketch.fill(1, 60, 30, 3, "V").fill(1, 60, 30, 1, "U").fill(0, 63, TILE, 1, "0");
}

/** A hole in the roof, with the beams showing in it. The same shape is what fresh planks cover later. */
function isHole(x: number, y: number): boolean {
	let ragged = grain(x >> 2, y >> 2, 303) * 6;
	return ((x - 31.5) / 24) ** 2 + ((y - 16) / 11) ** 2 < 1 - ragged / 14;
}

/** A hole in a roof, two tiles wide. */
function drawHole(): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		if (!isHole(x, y)) return isHole(x, y - 2) || isHole(x - 2, y) || isHole(x + 2, y) ? "5" : null;
		if (!isHole(x, y - 2)) return "0";
		if (x % 13 < 3) return x % 13 === 0 ? "F" : "H";
		return "9";
	});
}

/** The planks that cover a hole of a roof while it is mended, two tiles wide. */
function drawPatch(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [line, { from, to }] of [
		{ from: 8, to: 54 },
		{ from: 5, to: 57 },
		{ from: 9, to: 55 },
		{ from: 6, to: 52 },
	].entries()) {
		nail(sketch, { x: from, y: 4 + line * 6 }, to - from, line % 2, "fresh");
	}
	return sketch;
}

/** A scaffold three tiles wide and four high: posts, two floors of planks and a ladder. */
function drawScaffold(): Sketch {
	let [width, height] = [TILE * 3, TILE * 4];
	let sketch = new Sketch(height, width);
	let post = (x: number) =>
		sketch
			.fill(x - 1, 2, 6, height - 3, "0")
			.fill(x, 3, 4, height - 5, "f")
			.fill(x, 3, 1, height - 5, "e")
			.fill(x + 3, 3, 1, height - 5, "h");
	for (let [from, to] of [
		[12, 40],
		[62, 88],
	] as const) {
		for (let x = from; x < to; x++) {
			let y = Math.round(54 + ((x - from) / (to - from)) * 36);
			sketch
				.fill(x, y - 1, 1, 5, "0")
				.fill(x, y, 1, 3, "h")
				.fill(x, y, 1, 1, "f");
		}
	}
	for (let x of [6, 86]) post(x);
	for (let y of [44, 92]) {
		sketch
			.fill(1, y, 94, 8, "0")
			.fill(2, y + 1, 92, 6, "f")
			.fill(2, y + 1, 92, 1, "e");
		sketch.fill(2, y + 6, 92, 1, "h");
		for (let x of [31, 63]) sketch.fill(x, y + 1, 1, 6, "i");
	}
	for (let x of [44, 60]) {
		sketch
			.fill(x - 1, 34, 5, height - 35, "0")
			.fill(x, 35, 3, height - 37, "E")
			.fill(x, 35, 1, height - 37, "f");
	}
	for (let y = 40; y < height - 6; y += 9) {
		sketch
			.fill(47, y - 1, 13, 5, "0")
			.fill(47, y, 13, 3, "E")
			.fill(47, y, 13, 1, "f");
	}
	sketch.fill(22, 33, 12, 11, "0").fill(23, 35, 10, 8, "7").fill(23, 35, 3, 8, "6");
	sketch.fill(23, 34, 10, 2, "A").fill(26, 27, 2, 8, "F");
	return sketch;
}

/** Planks just cut, one on top of another, with a hammer on them. Two tiles wide. */
function drawPlanks(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [line, from] of [6, 3, 8].entries()) {
		let y = 24 - line * 6;
		sketch
			.fill(from, y, 50, 6, "f")
			.fill(from, y, 50, 1, "e")
			.fill(from, y + 5, 50, 1, "h");
		sketch.fill(from, y, 5, 6, "e").fill(from + 1, y + 2, 2, 2, "h");
	}
	sketch.fill(30, 7, 16, 3, "E").fill(26, 5, 5, 7, "7").fill(26, 5, 5, 1, "6");
	return outline(sketch);
}

/** Weeds that grew against a wall nobody looks after. */
function drawWeeds(): string[] {
	return new Sketch()
		.each((x, y) => {
			let blade = 9 + grain(x >> 1, 0, 304) * 15;
			if (y < TILE - blade || (x >> 1) % 3 === 2) return null;
			return band(
				grain(x, y >> 2, 305),
				[
					[0.3, "J"],
					[0.75, "K"],
				],
				"L",
			);
		})
		.tile();
}

/** A lantern on an iron arm, for a wall. */
const LANTERN: Grid = [
	"..00000000000...",
	".0777777777780..",
	"..0000000007800.",
	".........00780..",
	"........0uvvw0..",
	".......0uvvvvw0.",
	"......0000000000",
	"......0NNO00OP0.",
	"......0NOO0OOP0.",
	"......0NOO0OPP0.",
	"......0NOO0OPP0.",
	"......0NOO0OPP0.",
	"......0OOP0PPP0.",
	"......0000000000",
	".......0vwwwwG0.",
	"........000000..",
];

/** The lantern on its tile, which a wall holds from its right side or from its left one. */
function drawLantern(isFlipped: boolean): string[] {
	let grid = isFlipped ? LANTERN.map((row) => Array.from(row).reverse().join("")) : LANTERN;
	return new Sketch().stamp(grid, 8, 6).tile();
}

/** A string of small lanterns that hangs from the eaves, one tile of it. */
function drawGarland(): string[] {
	let sketch = new Sketch().each((x, y) => {
		let sag = 3 + Math.sin((x / TILE) * Math.PI) * 5;
		return Math.abs(y - sag) < 0.8 ? "0" : null;
	});
	for (let [x, y, key] of [
		[5, 6, "3"],
		[16, 9, "v"],
		[27, 6, "γ"],
	] as const) {
		sketch
			.fill(x - 3, y, 8, 9, "0")
			.fill(x - 2, y + 1, 6, 1, key)
			.fill(x - 2, y + 2, 6, 5, "O");
		sketch.fill(x - 1, y + 2, 2, 4, "N").fill(x - 2, y + 7, 6, 1, key);
	}
	return sketch.tile();
}

/** The great sign of the inn, two tiles wide: a bed under a moon, on a board with a golden edge. */
function drawBoard(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	sketch.fill(5, 3, 54, 27, "0").fill(6, 4, 52, 25, "v").fill(6, 4, 52, 1, "u");
	sketch.fill(6, 28, 52, 1, "w").fill(8, 6, 48, 21, "0").fill(9, 7, 46, 19, "δ");
	sketch.fill(9, 7, 46, 2, "ε");
	return sketch.stamp(
		[
			"......................uuu.........",
			".....................uuu..........",
			".u..................uuu.......u...",
			"....................uuu...........",
			".00.................uuuu....u.....",
			".0F0.........u.......uuuuu........",
			".0F0...................uuu......00",
			".0F00000000....................0F0",
			".0F0RRRRRR0000000000000000000000F0",
			".0F0RRRRVV0222222222222222222220F0",
			".0F000000000223333333333333333330F",
			".0FEEEEEEEEEEEEEEEEEEEEEEEEEEEEEF0",
			".0FGGGGGGGGGGGGGGGGGGGGGGGGGGGGGF0",
			".0F000000000000000000000000000000F",
			".0F0...........................0F0",
			".000...........................000",
		].map((row) => row.slice(0, 34)),
		15,
		8,
	);
}

/** The tiles only the inn uses. The ones that give light are named after what they are. */
export const INN_TILES: TileSet = {
	"boarded-window": drawBoarded(),
	...drawBoardedDoor().cut("door-boarded"),
	...drawOpenDoor().cut("door-open"),
	...drawHole().cut("roof-hole"),
	...drawPatch().cut("roof-patch"),
	...drawScaffold().cut("scaffold"),
	...drawPlanks().cut("planks"),
	weeds: drawWeeds(),
	"lamp-wall-e": drawLantern(false),
	"lamp-wall-w": drawLantern(true),
	"lamp-garland": drawGarland(),
	...drawBoard().cut("inn-board"),
};

/** Where the windows of each floor go, from the left side of the front. */
const WINDOWS = { low: [0.8, 5.2], high: [0.55, 1.8, 4.2, 5.45] } as const;

/** Where the holes of the roof are, from the left side and from the foot. */
const HOLES = [
	{ x: 0.7, y: -4.3 },
	{ x: 3.9, y: -3.9 },
] as const;

/** What tells each stage from the rest, over the same walls and roof. */
const FRONTS: Readonly<Record<InnStage, (stack: Stack, front: Front, door: number) => void>> = {
	closed(stack, { column, columns, foot }, door) {
		for (let { x, y } of HOLES) stack.piece("roof-hole", column + x, foot + y, 2, 1);
		for (let x of WINDOWS.low) stack.put("boarded-window", column + x, foot - 0.8);
		for (let x of WINDOWS.high) stack.put("boarded-window", column + x, foot - 1.9);
		stack.piece("door-boarded", door, foot - 1, 1, 2);
		for (let y of [0, 1, 2]) stack.put("ivy", column + 0.1, foot - y);
		stack.put("ivy", column + columns - 1.4, foot);
		for (let x of [1.2, 2.1, 4, 4.9, 6]) stack.put("weeds", column + x, foot);
	},
	repairs(stack, { column, foot }, door) {
		for (let { x, y } of HOLES) stack.piece("roof-patch", column + x, foot + y, 2, 1);
		stack.put("window-plain", column + WINDOWS.low[0], foot - 0.8);
		stack.put("boarded-window", column + WINDOWS.low[1], foot - 0.8);
		for (let [index, x] of WINDOWS.high.entries()) {
			stack.put(index < 2 ? "window-plain" : "boarded-window", column + x, foot - 1.9);
		}
		stack.piece("door-stone", door, foot - 1, 1, 2);
		stack.piece("scaffold", column + 4, foot - 3, 3, 4);
		stack.piece("planks", column + 0.7, foot, 2, 1);
	},
	open(stack, { column, foot }, door) {
		for (let x of WINDOWS.low) stack.put("window-flowers", column + x, foot - 0.8);
		for (let x of WINDOWS.high) stack.put("window-shutters", column + x, foot - 1.9);
		stack.piece("door-stone", door, foot - 1, 1, 2);
		stack.put("sign-inn", door + 1, foot - 1).put("lamp-wall-w", door - 1, foot - 1);
	},
	lit(stack, { column, columns, foot }, door) {
		for (let at of [0.3, 4.7]) stack.piece("dormer-red", column + at, foot - 4.7, 2, 2);
		for (let x = 0; x < columns; x++) stack.put("lamp-garland", column + x, foot - 2);
		for (let x of WINDOWS.low) stack.put("window-flowers", column + x, foot - 0.8);
		for (let x of WINDOWS.high) stack.put("window-shutters", column + x, foot - 1.75);
		let porch: Front = { column: door - 1, columns: 3, foot, height: 2 };
		layGable(stack, porch, STYLE, 1);
		stack.piece("inn-board", door - 0.5, foot - 2.1, 2, 1);
		stack.piece("door-open", door, foot - 1, 1, 2);
		stack.put("lamp-wall-w", door - 1, foot - 1).put("lamp-wall-e", door + 1, foot - 1);
	},
};

/** Puts the inn together at one of its stages. Smoke comes out once somebody lives in it. */
export function layInn(
	stage: InnStage,
	{ column, columns, door, row, rows }: Building,
): { stand: Stand; chimneys: Vector[] } {
	let foot = row + rows - 1;
	let stack = new Stack(foot);
	let front: Front = { column, columns, foot, height: STYLE.height };
	layWall(stack, front, STYLE, true);
	laySlope(stack, front, STYLE.roof, 3);
	let chimney = layChimney(stack, column + 3, foot - 5);
	FRONTS[stage](stack, front, door);
	return { stand: stack.stand(), chimneys: stage === "closed" ? [] : [chimney] };
}
