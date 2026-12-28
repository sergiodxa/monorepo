/**
 * What stands in the streets of the town as 32 by 32 tiles: trees, the well, lamps, benches, stalls and
 * signs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";

/** A ball of leaves: its middle and its radius. */
type Clump = readonly [x: number, y: number, radius: number];

/** Shades leaves by how close they are to the light, in clusters of two pixels. */
function leafAt(x: number, y: number, clumps: ReadonlyArray<Clump>, salt: number): string | null {
	let ragged = (grain(x >> 1, y >> 1, salt) - 0.5) * 3;
	let front = clumps.filter(([cx, cy, r]) => Math.hypot(x - cx, y - cy) + ragged * 0.5 < r).at(-1);
	if (front === undefined) return null;
	let [cx, cy, radius] = front;
	let light = (x - cx + (y - cy) * 1.5) / radius + ragged * 0.22;
	return band(
		light,
		[
			[-0.95, "I"],
			[-0.2, "J"],
			[0.65, "K"],
			[1.25, "L"],
		],
		"M",
	);
}

/** Draws the dark line around what is already there. */
export function outline(sketch: Sketch, key = "0"): Sketch {
	let rows = sketch.grid();
	let isEmpty = (x: number, y: number) => (rows[y]?.[x] ?? ".") === ".";
	return sketch.each((x, y) => {
		if (!isEmpty(x, y)) return null;
		let touches =
			!isEmpty(x - 1, y) || !isEmpty(x + 1, y) || !isEmpty(x, y - 1) || !isEmpty(x, y + 1);
		return touches ? key : null;
	});
}

/** The shadow a thing leaves around its foot, under what is already drawn. */
export function ground(sketch: Sketch, x: number, y: number, across: number, down: number): Sketch {
	let rows = sketch.grid();
	return sketch.each((column, row) => {
		if (rows[row]![column] !== ".") return null;
		return Math.hypot((column - x) / across, (row - y) / down) < 1 ? "_" : null;
	});
}

/** A leafy tree, three tiles by three, standing on the middle one of its lower row. */
function drawOak(variant: number): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	sketch.each((x, y) => {
		let half = 6 + Math.max(0, y - 80) * 0.6;
		if (y < 58 || y > 88 || Math.abs(x - 48) > half) return null;
		return band(
			(x - 48) / half + (grain(x, y >> 2, 91) - 0.5) * 0.8,
			[
				[-0.3, "E"],
				[0.4, "F"],
			],
			"G",
		);
	});
	let clumps: Clump[] =
		variant === 0
			? [
					[48, 34, 26],
					[26, 44, 17],
					[70, 44, 17],
					[36, 24, 17],
					[60, 22, 16],
					[48, 50, 19],
					[47, 14, 12],
				]
			: [
					[48, 38, 25],
					[70, 36, 17],
					[27, 40, 18],
					[58, 22, 17],
					[38, 20, 16],
					[36, 52, 15],
					[60, 52, 16],
				];
	sketch.each((x, y) => leafAt(x, y, clumps, 92 + variant));
	return ground(outline(sketch), 48, 86, 26, 7);
}

/** A pine, in three layers of branches. */
function drawPine(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	sketch.fill(44, 72, 8, 17, "F").fill(44, 72, 2, 17, "E").fill(50, 72, 2, 17, "G");
	for (let [top, bottom, half] of [
		[40, 78, 25],
		[22, 58, 20],
		[4, 38, 14],
	] as const) {
		sketch.each((x, y) => {
			let share = (y - top) / (bottom - top);
			let ragged = (grain(x >> 2, bottom, 95) - 0.5) * 6;
			if (share < 0 || y > bottom + ragged || Math.abs(x - 47.5) > share * half + 1) return null;
			let light =
				(x - 47.5) / (half * share + 1) + share * 0.7 + (grain(x >> 1, y >> 1, 96) - 0.5) * 0.7;
			if (y > bottom + ragged - 3) return "M";
			return band(
				light,
				[
					[-0.45, "J"],
					[0.35, "K"],
					[0.95, "L"],
				],
				"M",
			);
		});
	}
	return ground(outline(sketch), 48, 86, 20, 6);
}

/** Where the apples hang on a tree. */
const APPLES = [
	[24, 38],
	[36, 30],
	[52, 18],
	[62, 34],
	[74, 46],
	[44, 48],
	[31, 52],
	[58, 56],
	[47, 34],
	[70, 26],
] as const;

/** An apple tree, a leafy tree with red fruit and some of it on the grass. */
function drawAppleTree(): Sketch {
	let sketch = drawOak(1);
	for (let [x, y] of APPLES) {
		sketch.fill(x + 1, y, 4, 6, "0").fill(x, y + 1, 6, 4, "0");
		sketch
			.fill(x + 1, y + 1, 4, 4, "3")
			.fill(x + 1, y + 1, 3, 3, "2")
			.fill(x + 1, y + 1, 1, 1, "1");
	}
	for (let [x, y] of [
		[28, 88],
		[66, 84],
	] as const) {
		sketch
			.fill(x, y, 5, 5, "0")
			.fill(x + 1, y + 1, 3, 3, "3")
			.fill(x + 1, y + 1, 1, 1, "1");
	}
	return sketch;
}

/** What hangs from the drying line: where it starts, how wide and long it is, and its colors. */
const LAUNDRY = [
	{ x: 14, width: 20, length: 27, light: "g", paint: "A", shade: "C" },
	{ x: 39, width: 14, length: 18, light: "1", paint: "2", shade: "4" },
	{ x: 58, width: 20, length: 24, light: "O", paint: "P", shade: "t" },
] as const;

/** A drying line between two posts with clothes on it, three tiles wide and two high. */
function drawClothesline(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 3);
	let sag = (x: number) => 14 + Math.round(4 * Math.sin(((x - 8) / 80) * Math.PI));
	for (let x of [6, 86]) {
		sketch
			.fill(x, 8, 5, 52, "F")
			.fill(x, 8, 2, 52, "E")
			.fill(x + 4, 8, 1, 52, "G");
		sketch.fill(x - 3, 11, 11, 3, "F").fill(x - 3, 11, 11, 1, "E");
	}
	sketch.each((x, y) => (x > 10 && x < 86 && y === sag(x) ? "B" : null));
	for (let { length, light, paint, shade, width, x } of LAUNDRY) {
		sketch.each((column, row) => {
			let across = column - x;
			let down = row - sag(column);
			if (across < 0 || across >= width || down < 0 || down >= length) return null;
			if (down === length - 1 || across === width - 1) return shade;
			if (across % 6 === 5 && down > 5) return shade;
			return across % 6 === 0 || down === 0 ? light : paint;
		});
		for (let peg of [x + 1, x + width - 3]) sketch.fill(peg, sag(peg) - 2, 2, 4, "v");
	}
	outline(sketch);
	return ground(ground(sketch, 8, 59, 9, 3), 88, 59, 9, 3);
}

/** A round bush. */
function drawBush(): string[] {
	let clumps: Clump[] = [
		[10, 19, 8],
		[22, 19, 8],
		[16, 14, 9],
	];
	let sketch = new Sketch().each((x, y) => leafAt(x, y, clumps, 97));
	return ground(outline(sketch), 16, 27, 14, 4).tile();
}

/** The well, two tiles wide and three high, with its roof and its bucket. */
function drawWell(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch.each((x, y) => {
		let across = (x - 31.5) / 25;
		let rim = Math.hypot(across, (y - 66) / 9);
		if (rim < 0.72)
			return band(
				y,
				[
					[63, "9"],
					[68, "t"],
				],
				"s",
			);
		if (rim < 1) return x < 34 ? "U" : "V";
		if (Math.abs(across) >= 1 || y < 66) return null;
		let bottom = 82 + Math.sqrt(1 - across ** 2) * 9;
		if (y > bottom) return null;
		let row = Math.floor((y - Math.sqrt(1 - across ** 2) * 9) / 6);
		let joint = (Math.round(Math.asin(across) * 14) + row * 5 + 70) % 10 === 0;
		if (joint || Math.floor(y - Math.sqrt(1 - across ** 2) * 9) % 6 === 0) return "Y";
		return band(
			across,
			[
				[-0.3, "V"],
				[0.4, "W"],
			],
			"X",
		);
	});
	for (let x of [8, 51])
		sketch
			.fill(x, 26, 5, 42, "F")
			.fill(x, 26, 1, 42, "E")
			.fill(x + 4, 26, 1, 42, "H");
	sketch.fill(12, 38, 40, 3, "F").fill(12, 38, 40, 1, "E").fill(31, 41, 1, 12, "C");
	sketch
		.fill(26, 52, 12, 10, "F")
		.fill(26, 52, 12, 2, "7")
		.fill(26, 58, 12, 2, "7")
		.fill(26, 54, 2, 8, "E");
	sketch.each((x, y) => {
		let slope = y - 8 - Math.abs(x - 31.5) * 0.18;
		if (x < 3 || x > 60 || slope < 0 || slope > 21) return null;
		if (slope < 3) return "β";
		if (slope > 19) return "ε";
		let row = Math.floor(slope / 6);
		if (Math.floor(slope) % 6 === 0 || (x + row * 4) % 8 === 0) return "δ";
		return band(grain((x + row * 4) >> 3, row, 98), [[0.3, "β"]], "γ");
	});
	return ground(outline(sketch), 32, 88, 30, 7);
}

/** A street lamp, one tile wide and three high. */
function drawLamp(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE);
	sketch
		.fill(14, 34, 4, 50, "8")
		.fill(14, 34, 1, 50, "6")
		.fill(12, 42, 8, 3, "7")
		.fill(12, 66, 8, 3, "7");
	sketch.fill(9, 82, 14, 6, "8").fill(9, 82, 14, 2, "7").fill(11, 78, 10, 4, "7");
	sketch
		.fill(8, 14, 16, 20, "8")
		.fill(10, 17, 12, 14, "P")
		.fill(11, 18, 10, 12, "O")
		.fill(13, 21, 6, 8, "N");
	sketch
		.fill(15, 16, 2, 16, "8")
		.fill(6, 11, 20, 3, "7")
		.fill(9, 8, 14, 3, "8")
		.fill(13, 5, 6, 3, "7")
		.fill(8, 32, 16, 2, "7");
	return ground(outline(sketch), 16, 88, 12, 4);
}

/** A bench, two tiles wide. */
function drawBench(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let x of [8, 51]) sketch.fill(x, 6, 5, 23, "8").fill(x, 6, 2, 23, "7");
	for (let y of [5, 10])
		sketch
			.fill(5, y, 54, 4, "F")
			.fill(5, y, 54, 1, "E")
			.fill(5, y + 3, 54, 1, "G");
	sketch.fill(4, 17, 56, 6, "E").fill(4, 19, 56, 1, "F").fill(4, 22, 56, 2, "G");
	return ground(outline(sketch), 32, 28, 30, 4);
}

/** A wooden crate, one tile wide and two high. */
function drawCrate(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.fill(3, 32, 26, 9, "E").fill(3, 41, 26, 20, "F");
	for (let x of [9, 16, 22]) sketch.fill(x, 33, 1, 8, "F").fill(x, 42, 1, 18, "G");
	sketch.each((x, y) =>
		x > 5 && x < 26 && y >= 44 && y < 58 && Math.abs((x - 4) * 0.6 - (y - 44)) < 2 ? "E" : null,
	);
	sketch
		.fill(3, 41, 26, 3, "E")
		.fill(3, 57, 26, 4, "E")
		.fill(3, 60, 26, 1, "G")
		.fill(3, 41, 3, 20, "E")
		.fill(26, 41, 3, 20, "G");
	return ground(outline(sketch), 17, 60, 16, 4);
}

/** A barrel, one tile wide and two high. */
function drawBarrel(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		let top = Math.hypot((x - 15.5) / 11, (y - 33) / 4.5);
		if (top < 0.75) return x % 5 === 0 ? "G" : "F";
		if (top < 1) return "E";
		let half = 11 + Math.sin(((y - 33) / 27) * Math.PI) * 2;
		let bottom = 57 + Math.sqrt(Math.max(0, 1 - ((x - 15.5) / half) ** 2)) * 4;
		if (y < 33 || y > bottom || Math.abs(x - 15.5) > half) return null;
		let bend = Math.round(Math.sqrt(Math.max(0, 1 - ((x - 15.5) / half) ** 2)) * 4);
		let hoop = y - bend;
		if ((hoop >= 37 && hoop < 40) || (hoop >= 51 && hoop < 54)) return x < 13 ? "6" : "7";
		if ((x + 1) % 5 === 0) return "G";
		return band(
			x,
			[
				[9, "E"],
				[21, "F"],
			],
			"G",
		);
	});
	return ground(outline(sketch), 16, 59, 15, 4);
}

/** A market stall, three tiles wide and three high: fruit and bread under a striped cloth. */
function drawStall(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	for (let x of [5, 87]) {
		sketch
			.fill(x, 26, 4, 64, "F")
			.fill(x, 26, 1, 64, "E")
			.fill(x + 3, 26, 1, 64, "H");
	}
	sketch.fill(9, 38, 78, 20, "H");
	sketch.fill(3, 58, 90, 10, "E").fill(3, 58, 90, 1, "B").fill(3, 68, 90, 20, "F");
	sketch.fill(3, 68, 90, 2, "G");
	for (let x = 13; x < 90; x += 10) sketch.fill(x, 70, 1, 18, "G");
	let goods = [
		["3", "Q"],
		["v", "u"],
		["J", "I"],
		["w", "E"],
	] as const;
	for (let [index, [paint, light]] of goods.entries()) {
		let x = 8 + index * 20;
		sketch.fill(x - 1, 53, 18, 9, "G").fill(x, 54, 16, 7, "H");
		for (let fruit = 0; fruit < 7; fruit++) {
			let isUpper = fruit > 3;
			let [at, up] = [x + (fruit % 4) * 4 + (isUpper ? 2 : 0), isUpper ? 50 : 54];
			sketch.fill(at, up, 4, 5, "0").fill(at, up, 3, 4, paint).fill(at, up, 2, 2, light);
		}
	}
	sketch.each((x, y) => {
		if (x < 1 || x > 94 || y < 8 || y > 36) return null;
		let step = (x + 5) % 12;
		let isBlue = Math.floor((x + 5) / 12) % 2 === 0;
		if (y > (step > 0 && step < 11 ? 36 : 33)) return null;
		if (y < 11) return isBlue ? "α" : "g";
		if (y === 26) return isBlue ? "ε" : "D";
		if (y > 26) return isBlue ? "δ" : "C";
		return isBlue ? "γ" : "R";
	});
	return ground(outline(sketch), 48, 88, 47, 5);
}

/** A signpost with two boards, one tile wide and two high. */
function drawSignpost(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.fill(14, 14, 4, 46, "F").fill(14, 14, 1, 46, "E").fill(17, 14, 1, 46, "H");
	sketch
		.fill(5, 18, 24, 9, "E")
		.fill(29, 20, 1, 5, "E")
		.fill(5, 26, 24, 1, "G")
		.fill(8, 21, 16, 1, "G")
		.fill(8, 23, 11, 1, "G");
	sketch
		.fill(3, 32, 24, 9, "F")
		.fill(2, 34, 1, 5, "F")
		.fill(3, 40, 24, 1, "H")
		.fill(7, 35, 15, 1, "H")
		.fill(7, 37, 10, 1, "H");
	return ground(outline(sketch), 16, 60, 11, 3);
}

/** Where the papers of the board of notices are and their size, in the order they are pinned up. */
const PAPERS = [
	[10, 19, 11, 14],
	[40, 20, 12, 15],
	[24, 18, 13, 10],
	[25, 30, 10, 10],
	[13, 35, 9, 6],
] as const;

/** The board of notices, two tiles by two, with some of its papers. */
export function drawNoticeBoard(papers: number = PAPERS.length, roof = "βγε"): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	for (let x of [7, 53])
		sketch
			.fill(x, 12, 4, 49, "F")
			.fill(x, 12, 1, 49, "E")
			.fill(x + 3, 12, 1, 49, "H");
	sketch
		.fill(4, 13, 56, 32, "F")
		.fill(4, 13, 56, 2, "E")
		.fill(4, 43, 56, 2, "H")
		.fill(7, 17, 50, 25, "w");
	for (let [x, y, width, height] of PAPERS.slice(0, papers)) {
		sketch
			.fill(x + 1, y + 1, width, height, "H")
			.fill(x, y, width, height, "A")
			.fill(x, y + height - 1, width, 1, "C");
		for (let line = 3; line < height - 2; line += 2)
			sketch.fill(x + 2, y + line, width - 4 - (line % 3), 1, "D");
		sketch.fill(x + (width >> 1), y, 2, 2, "3");
	}
	let [light, plain, dark] = Array.from(roof) as [string, string, string];
	sketch.fill(2, 6, 60, 6, plain).fill(2, 6, 60, 2, light).fill(2, 11, 60, 2, dark);
	return ground(outline(sketch), 32, 60, 30, 4);
}

/** The tiles of what stands in the streets. */
export const PROP_TILES: TileSet = {
	...drawOak(0).cut("oak-0"),
	...drawOak(1).cut("oak-1"),
	...drawPine().cut("pine"),
	...drawAppleTree().cut("apple-tree"),
	...drawClothesline().cut("clothesline"),
	bush: drawBush(),
	...drawWell().cut("well"),
	...drawLamp().cut("lamp"),
	...drawBench().cut("bench"),
	...drawCrate().cut("crate"),
	...drawBarrel().cut("barrel"),
	...drawStall().cut("stall"),
	...drawSignpost().cut("sign"),
	...drawNoticeBoard().cut("notice-board"),
};
