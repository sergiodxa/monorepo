/**
 * The mountain along the top of the town as 32 by 32 tiles, and the old entrance to the dungeon in it:
 * cliffs with grassy ledges, the carved arch, and the terrace with its columns, statues and braziers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { flip } from "../sprite";

import { ground, outline } from "./props";

/** How many tiles the pattern of each surface takes before it repeats. */
export const ROCK_REPEAT = { cliff: [4, 3], ledge: 4, slab: [3, 2] } as const;

/** The size of the pattern of the cliff, in pixels. */
const CLIFF = { width: TILE * 4, height: TILE * 3 } as const;

/** The crags of the cliff, by their middle and how much larger than the rest each one is. */
const CRAGS = [
	[14, 18, 9],
	[42, 6, 2],
	[63, 28, 7],
	[92, 12, 10],
	[118, 34, 4],
	[33, 48, 5],
	[8, 70, 3],
	[52, 74, 10],
	[82, 58, 1],
	[104, 78, 8],
	[126, 62, 2],
	[28, 90, 2],
	[74, 92, 3],
] as const;

/** The shortest way between two places of a pattern that repeats. */
function apart(one: number, other: number, whole: number): number {
	let gap = (((one - other) % whole) + whole) % whole;
	return gap > whole / 2 ? gap - whole : gap;
}

/** A cliff of tall crags, each with a lit side, a dark one and a crack around it; farther is darker. */
function cliffAt(x: number, y: number, isFar = false): string {
	let bend = Math.round(Math.sin((y / CLIFF.height) * Math.PI * 6) * 2);
	let near = CRAGS.map(([cx, cy, size], index) => {
		let across = apart(x + bend, cx, CLIFF.width);
		let down = apart(y, cy, CLIFF.height);
		return {
			across,
			down,
			index,
			far: Math.hypot(across, down * 0.6) + Math.abs(across) * 0.3 - size,
		};
	}).sort((a, b) => a.far - b.far);
	let [first, second] = [near[0]!, near[1]!];
	let edge = second.far - first.far;
	if (edge < 1.1) return isFar ? "8" : "Y";
	if (edge < 2.8 && first.across + first.down * 0.6 < 0) return isFar ? "W" : "U";
	let tone = grain(first.index, 1, 110) * 0.4 - 0.2;
	let rough = (grain(x >> 1, y >> 2, 111) - 0.5) * 0.35;
	let plane = first.across > 3 + first.down * 0.2 ? 0.45 : 0;
	let light = first.across / 26 + first.down / 48 + tone + rough + plane;
	if (isFar)
		return band(
			light,
			[
				[0, "W"],
				[0.75, "X"],
			],
			"Y",
		);
	return band(
		light,
		[
			[-0.35, "V"],
			[0.42, "W"],
			[1.05, "X"],
		],
		"Y",
	);
}

/** How far a broken edge moves at a place along it, the same at both ends of a tile. */
function brokenAt(along: number): number {
	let turn = (along / TILE) * Math.PI * 2;
	return Math.round(Math.sin(turn + 0.7) * 1.6 + Math.sin(turn * 3) * 1.2);
}

/** Every tile of the cliff: in the middle, at its foot, and on the side where it ends. */
function drawCliffs(): Record<string, Grid> {
	let tiles: Record<string, Grid> = {};
	for (let level of ["face", "far", "foot"] as const) {
		for (let side of ["m", "w", "e"] as const) {
			let sketch = new Sketch(CLIFF.height, CLIFF.width).each((x, y) => {
				let [across, down] = [x % TILE, y % TILE];
				let lines: number[] = [];
				if (level === "foot") lines.push(TILE - 6 + brokenAt(across) - down);
				if (side === "w") lines.push(across - 4 + brokenAt(down));
				if (side === "e") lines.push(TILE - 5 + brokenAt(down) - across);
				let inside = Math.min(...lines, TILE);
				if (inside < 0) return level === "foot" && inside > -5 ? "_" : null;
				if (inside < 1.5) return "0";
				if (inside < 5 && side !== "w") return inside < 3 ? "8" : "T";
				return cliffAt(x, y, level === "far");
			});
			Object.assign(tiles, sketch.cut(`cliff-${level}-${side}`));
		}
	}
	return tiles;
}

/** The grass of a ledge from its back, in the shadow of the cliff, to the tufts over its edge. */
function ledgeAt(x: number, y: number, edge: number): string | null {
	if (y < 3) return grain(x >> 1, y, 112) > 0.4 ? "8" : "T";
	if (y < 6) return "L";
	if (y < edge) return band(grain(x >> 1, y, 113), [[0.12, "b"]], y < 9 ? "K" : "c");
	let tuft = grain(x >> 1, 7, 114) * 6;
	if (y < edge + tuft) return grain(x, y, 115) > 0.5 ? "d" : "K";
	if (y < edge + tuft + 1.5) return "M";
	if (y < edge + tuft + 5) return "8";
	return y < edge + tuft + 9 ? "Y" : null;
}

/** A ledge with grass across the cliff, in tiles that repeat, and both of its ends. */
function drawLedges(): Record<string, Grid> {
	let whole = TILE * ROCK_REPEAT.ledge;
	let edgeOf = (x: number) =>
		15 + Math.round(Math.sin((x / whole) * Math.PI * 4) * 2 + Math.sin((x / whole) * Math.PI * 10));
	let middle = new Sketch(TILE, whole).each((x, y) => ledgeAt(x, y, edgeOf(x)));
	let end = (isLeft: boolean) =>
		new Sketch()
			.each((x, y) => {
				let along = isLeft ? x : TILE - 1 - x;
				let share = Math.min(1, along / 24) ** 0.6;
				let top = Math.round((1 - share) * 9);
				if (y < top || along < 2) return null;
				let edge = Math.round(4 + (edgeOf(isLeft ? 0 : whole - 1) - 4) * share);
				return ledgeAt(x, y, edge);
			})
			.tile();
	return { ...middle.cut("ledge"), "ledge-w": end(true), "ledge-e": end(false) };
}

/** Where the arch turns from its pillars, and how far its stones and its opening go. */
const ARCH = { middle: 79.5, spring: 78, outer: 77, inner: 50 } as const;

/** Marks cut in the stones of the arch, which still glow. */
const RUNES: ReadonlyArray<Grid> = [
	["!..!", "!!!!", "..!.", "..!.", ".!!."],
	[".!!.", "!..!", ".!!.", ".!..", ".!!!"],
	["!.!.", "!.!!", "!!!.", "!...", "!..."],
];

/** The stones of the arch, cut long ago: uneven, chipped and with moss in their joints. */
function stoneAt(x: number, y: number): string | null {
	let { middle, outer, inner, spring } = ARCH;
	let far = Math.hypot(x - middle, Math.min(0, y - spring));
	let chip = grain(x >> 2, y >> 2, 120) > 0.8 ? 3 : 0;
	if (far > outer - chip || far < inner) return null;
	if (far > outer - chip - 1.5) return "0";
	let isPillar = y >= spring;
	let along = isPillar ? (y - spring) / 21 : (Math.atan2(spring - y, x - middle) / Math.PI) * 11;
	let stone = Math.floor(along);
	let width = isPillar ? 21 : 18;
	let from = (along - stone) * width;
	let ring = far > (outer + inner) / 2 + 3;
	if (from < 1.4 || from > width - 0.8) return grain(x, y, 121) > 0.75 ? "L" : "Y";
	if (Math.abs(far - (outer + inner) / 2 - 3) < 0.8) return "Y";
	if (far < inner + 2) return "8";
	if (grain(x >> 1, y >> 1, 122) > 0.95) return "Y";
	let light = (x - middle) / outer + grain(stone + (ring ? 20 : 0), x > middle ? 1 : 2, 123) * 0.7;
	if (from < 3.2 || (far > outer - 5 && x < middle)) return "U";
	return band(
		light + (grain(x, y, 124) > 0.9 ? 0.3 : 0),
		[
			[-0.25, "U"],
			[0.45, "V"],
			[0.95, "W"],
		],
		"X",
	);
}

/** What shows inside of the arch: old steps that go down into a blue glow. */
function depthsAt(x: number, y: number): string {
	let { inner, middle } = ARCH;
	let from = 112;
	if (y > from) {
		let step = Math.floor((y - from - 1) / 8);
		let half = 31 + step * 3.4;
		if (Math.abs(x - middle) > half) return "9";
		let line = (y - from - 1) % 8;
		if (line === 0 && grain(x >> 1, step, 125) > 0.85) return "s";
		return band(
			line,
			[
				[2, "p"],
				[5, "r"],
			],
			"t",
		);
	}
	if (grain(x, y, 126) > 0.993) return "N";
	let glow = Math.hypot((x - middle) * 1.25, y - from - 4) + grain(x, y, 127) * 9;
	return band(
		glow,
		[
			[18, "p"],
			[32, "q"],
			[48, "r"],
			[62, "s"],
			[inner + 24, "t"],
			[inner + 34, "ε"],
		],
		"9",
	);
}

/** The entrance to the dungeon, five tiles by five: older and larger than any door of the town. */
function drawEntrance(): Sketch {
	let size = TILE * 5;
	let { inner, middle, outer, spring } = ARCH;
	let sketch = new Sketch(size, size).each((x, y) => {
		let far = Math.hypot(x - middle, Math.min(0, y - spring));
		if (far < inner - 1.5) return depthsAt(x, y);
		return far < inner ? "0" : stoneAt(x, y);
	});
	for (let x of [Math.round(middle - outer) - 1, Math.round(middle + inner) - 2]) {
		let width = outer - inner + 4;
		for (let [y, height] of [
			[spring - 5, 9],
			[size - 13, 13],
		] as const) {
			sketch
				.fill(x, y, width, height, "0")
				.fill(x + 1, y + 1, width - 2, height - 2, "V")
				.fill(x + 1, y + 1, width - 2, 2, "U")
				.fill(x + width - 6, y + 3, 5, height - 4, "W")
				.fill(x + 1, y + height - 3, width - 2, 2, "X");
		}
	}
	let turns = [0.23, 0.36, 0.64, 0.77];
	for (let [index, turn] of turns.entries()) {
		let far = (outer + inner) / 2 - 6;
		let x = Math.round(middle - 2 + Math.cos(turn * Math.PI) * far);
		sketch.stamp(RUNES[index % 3]!, x, Math.round(spring - 2 - Math.sin(turn * Math.PI) * far));
	}
	sketch
		.fill(65, 0, 30, 32, "0")
		.fill(66, 1, 28, 30, "V")
		.fill(66, 1, 28, 3, "U")
		.fill(89, 4, 5, 27, "X")
		.fill(66, 28, 28, 3, "X");
	return sketch.stamp(
		[
			".....0000.....",
			"...00gggg00...",
			"..0gNNNNNNO0..",
			"..0N!NNNN!O0..",
			".0gNNNNNNNNO0.",
			".0N000NN000O0.",
			".0N0?0NN0?0O0.",
			".0N000NN000O0.",
			".0NNNN00NNNO0.",
			"..0NNN00NNO0..",
			"...0NNNNNO0...",
			"...0N0N0NO0...",
			"...0N0N0NO0...",
			"....000000....",
		],
		73,
		8,
	);
}

/** The large old slabs of the terrace: worn, cracked, each a little different from the next. */
function slabAt(x: number, y: number): string {
	let row = Math.floor(y / 21.4);
	let moved = (x + [0, 17, 40][row]!) % 96;
	let widths = [
		[36, 28, 32],
		[30, 38, 28],
		[34, 26, 36],
	][row]!;
	let slab = 0;
	while (moved >= widths[slab]!) moved -= widths[slab++]!;
	let line = y - Math.ceil(row * 21.4);
	let last = widths[slab]! - 1;
	if (line === 0 || moved === 0) return "Y";
	if ((moved === 1 || moved === last) && line === 1) return "Y";
	let crack = Math.round(moved * 0.7 + Math.sin(moved / 3) * 2.5) - 4;
	if ((slab + row) % 3 === 0 && line === crack && moved < last - 6) return "X";
	if (line === 1 || moved === 1) return "U";
	if (grain(x, y, 131) > 0.965) return "X";
	return grain(slab, row, 132) > 0.55 ? "V" : "W";
}

/** The two steps down from the terrace to the square. */
function drawSteps(side: "m" | "w" | "e"): string[] {
	return new Sketch()
		.each((x, y) => {
			let across = side === "e" ? TILE - 1 - x : x;
			if (side !== "m" && across < (y < 15 ? 0 : 1)) return "0";
			if (side !== "m" && across < 7) return band(y % 16, [[2, "U"]], across > 5 ? "Y" : "V");
			let line = y % 15;
			if (y === 30) return "0";
			if (y > 30) return "i";
			if (line === 9 || line === 14) return "Y";
			if (line > 9) return (x + (y > 15 ? 12 : 0)) % 32 === 5 ? "Y" : "X";
			if (line === 0) return "U";
			return grain(x >> 1, y, 133) > 0.94 ? "W" : "V";
		})
		.tile();
}

/** The low kerb at a side of the terrace. */
function drawKerb(): string[] {
	return new Sketch()
		.each((x, y) => {
			if (x > 8) return null;
			if (x === 0 || x === 8) return "0";
			if (y % 16 === 15) return "Y";
			if (x < 3) return "U";
			return x > 5 ? "X" : "V";
		})
		.tile();
}

/** A crystal in a crack of the terrace. */
function drawSprout(variant: number): string[] {
	let small: Grid = ["...0..", "..0g0.", "..0!0.", ".0g!?0", ".0!?0.", "00!?00", ".0000."];
	let [x, y] = [
		[5, 6],
		[18, 14],
		[11, 20],
	][variant]!;
	let sketch = new Sketch().each((across, down) => {
		let crack = down - y! - 5 - Math.round(Math.sin(across / 3) * 1.5);
		return crack === 0 && Math.abs(across - x! - 3) < 13 ? "?" : null;
	});
	return sketch
		.stamp(small, x!, y!)
		.stamp(["0.", "!0", "?0"], x! + 7, y! + 4)
		.tile();
}

/** A column of the old terrace, one tile wide and three high; broken, only its lower part stands. */
function drawColumn(isBroken: boolean): Sketch {
	let sketch = new Sketch(TILE * 3, TILE);
	let top = isBroken ? 50 : 14;
	sketch.each((x, y) => {
		let across = x - 15.5;
		if (Math.abs(across) > 9 || y < top || y > 84) return null;
		if (isBroken && y < top + 6 + Math.sin(x / 2.2) * 5) return null;
		if (Math.abs((y - 40) % 24) < 1) return "Y";
		if ((x - 7) % 4 === 3) return across < 2 ? "X" : "Y";
		if (grain(x >> 1, y >> 2, 141) > 0.93) return "X";
		return band(
			across,
			[
				[-4, "U"],
				[3, "V"],
				[6, "W"],
			],
			"X",
		);
	});
	let block = (x: number, y: number, width: number, height: number) =>
		sketch
			.fill(x, y, width, height, "0")
			.fill(x + 1, y + 1, width - 2, height - 2, "V")
			.fill(x + 1, y + 1, width - 2, 2, "U")
			.fill(x + 1, y + height - 3, width - 2, 2, "X");
	block(3, 82, 26, 10);
	if (!isBroken) {
		block(4, 7, 24, 9);
		sketch.each((x, y) => (y < 10 && x > 20 && y < 7 + (x - 20) * 0.7 ? "." : null));
	}
	sketch.each((x, y) => {
		let isVine = Math.abs(x - 10 - Math.sin(y / 6) * 4) < 2 && y > 58 && y < 84;
		return isVine && grain(x, y, 142) > 0.3 ? "K" : null;
	});
	return ground(outline(sketch), 16, 91, 16, 4);
}

/** An old statue on its base, two tiles wide and three high: a hooded guard with a sword. */
function drawStatue(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	let shade = (share: number, dark: string) =>
		band(
			share,
			[
				[-0.35, "U"],
				[0.2, "V"],
				[0.65, "W"],
			],
			dark,
		);
	sketch.each((x, y) => {
		let across = x - 31.5;
		let hood = Math.hypot(across, (y - 20) * 0.9);
		if (y < 30 && hood < 10.5) {
			if (Math.hypot(across, (y - 22) * 0.85) < 6.2) return y < 20 || hood > 6.5 ? "9" : "Y";
			return shade(across / 10, "X");
		}
		let half = y < 36 ? 9 + (y - 26) * 0.7 : 16 - (y - 36) * 0.09;
		if (y < 28 || y > 70 || Math.abs(across) > half) return null;
		let fold = Math.sin(x * 0.75 + (y > 48 ? 0.6 : 0)) > 0.72 && y > 40;
		if (fold) return "Y";
		return shade(across / half, "X");
	});
	sketch
		.fill(29, 34, 5, 38, "0")
		.fill(30, 41, 3, 31, "U")
		.fill(32, 41, 1, 31, "W")
		.fill(24, 39, 15, 4, "0")
		.fill(25, 40, 13, 2, "V")
		.fill(30, 34, 3, 6, "W")
		.fill(26, 43, 5, 5, "V")
		.fill(33, 43, 5, 5, "W")
		.fill(26, 47, 12, 1, "Y");
	for (let [x, y] of [
		[28, 23],
		[34, 23],
	] as const)
		sketch.fill(x, y, 2, 2, "!");
	sketch
		.fill(9, 70, 46, 6, "V")
		.fill(9, 70, 46, 2, "U")
		.fill(9, 75, 46, 1, "Y")
		.fill(12, 76, 40, 13, "W")
		.fill(12, 76, 3, 13, "V")
		.fill(47, 76, 5, 13, "X")
		.fill(9, 88, 46, 4, "X")
		.fill(9, 88, 46, 1, "V");
	for (let x = 20; x < 44; x += 5) sketch.fill(x, 80, 3, 1, "Y").fill(x, 82, 2, 3, "Y");
	sketch.each((x, y) =>
		y > 60 && y < 90 && x < 24 && grain(x >> 1, y >> 1, 143) > 0.82 && x > 11 ? "K" : null,
	);
	return ground(outline(sketch), 32, 91, 30, 4);
}

/** A bronze brazier on a stone foot, one tile wide and three high. Its flame is apart, as it moves. */
function drawBrazier(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE);
	sketch.fill(12, 62, 8, 22, "W").fill(12, 62, 2, 22, "V").fill(18, 62, 2, 22, "X");
	for (let y of [66, 76]) sketch.fill(12, y, 8, 1, "Y");
	sketch.fill(7, 83, 18, 8, "V").fill(7, 83, 18, 2, "U").fill(7, 89, 18, 2, "X");
	sketch.each((x, y) => {
		let across = x - 15.5;
		let half = 14 * Math.sqrt(Math.max(0, 1 - ((y - 50) / 13) ** 2));
		if (y < 50 || y > 62 || Math.abs(across) > half) return null;
		if (y < 53) return y === 50 ? "u" : "v";
		if (y === 56 && x % 4 !== 0) return "H";
		return band(
			across,
			[
				[-6, "v"],
				[5, "w"],
			],
			"G",
		);
	});
	sketch.fill(3, 48, 26, 2, "H").fill(5, 48, 22, 1, "y");
	return ground(outline(sketch), 16, 91, 15, 4);
}

/** The flame of a brazier, one tile, in a frame of its movement. */
function drawFlame(frame: number): string[] {
	let sketch = new Sketch().each((x, y) => {
		let up = (TILE - 1 - y) / 30;
		let sway = Math.sin(up * 5 + frame * 2.1) * 3 * up;
		let half = 12 * (1 - up) ** 0.75 * (0.85 + Math.sin(up * 9 - frame * 2.1) * 0.18);
		let share = Math.abs(x - 15.5 - sway) / Math.max(0.1, half);
		if (share > 1 || up > 0.97 - (frame % 2) * 0.08) return null;
		return band(
			share + up * 0.75,
			[
				[0.42, "A"],
				[0.72, "u"],
				[1, "x"],
			],
			"y",
		);
	});
	return sketch.tile();
}

/** How many frames the flame of a brazier has. */
export const FLAMES = 4;

/** The tiles of the mountain and of the dungeon's entrance. */
export const ROCK_TILES: TileSet = {
	...drawCliffs(),
	...drawLedges(),
	...drawEntrance().cut("entrance"),
	...new Sketch(TILE * 2, TILE * 3).each(slabAt).cut("slab"),
	"steps-w": drawSteps("w"),
	"steps-m": drawSteps("m"),
	"steps-e": drawSteps("e"),
	"slab-kerb-w": drawKerb(),
	"slab-kerb-e": flip(drawKerb()),
	"sprout-0": drawSprout(0),
	"sprout-1": drawSprout(1),
	"sprout-2": drawSprout(2),
	...drawColumn(false).cut("column-0"),
	...drawColumn(true).cut("column-1"),
	...drawStatue().cut("statue"),
	...drawBrazier().cut("brazier"),
	...Object.fromEntries(
		Array.from({ length: FLAMES }, (_, frame) => [`flame-${frame}`, drawFlame(frame)]),
	),
};
