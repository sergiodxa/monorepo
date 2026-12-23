/**
 * The statues of the gods, for the altars of the church and the pedestal at home: figures of one stone
 * and one size on the same base, each told apart by its outline, and a stone still to be carved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

import { burn, FIRE_COLORS } from "./fire";
import { band, grain, Sketch } from "./sketch";

/** The size of a statue with its base, in pixels of the drawing. */
const SIZE = { width: 44, height: 66 } as const;

/** Pale stone from light to dark, gold, and the fire that only Kagutsuchi has. */
const PALETTE: Palette = {
	o: "#241f2c",
	c: "#f4f6f8",
	b: "#d2d7e0",
	a: "#a4abbc",
	A: "#767e96",
	D: "#525a72",
	z: "#ffe48c",
	y: "#e8b444",
	Y: "#a8702c",
	...FIRE_COLORS,
};

/** A point of a statue, with how thick the stone is there. */
type Joint = readonly [x: number, y: number, radius: number];

/** The key of the stone by how much it faces the light, from -1 to 1. */
function toneOf(light: number): string {
	return band(
		light,
		[
			[-0.62, "D"],
			[-0.2, "A"],
			[0.3, "a"],
			[0.72, "b"],
		],
		"c",
	);
}

/** How far a pixel is from a limb, in shares of its thickness, and how much light it gets there. */
function reach(x: number, y: number, from: Joint, to: Joint): { far: number; light: number } {
	let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
	let long = dx * dx + dy * dy;
	let along = long === 0 ? 0 : ((x - from[0]) * dx + (y - from[1]) * dy) / long;
	let share = Math.min(1, Math.max(0, along));
	let radius = from[2] + (to[2] - from[2]) * share;
	let [across, down] = [x - from[0] - dx * share, y - from[1] - dy * share];
	let light = (-across * 0.75 - down * 0.66) / radius;
	return { far: Math.hypot(across, down) - radius, light };
}

/** Carves a rounded limb with its own dark edge, so it stands out from what is behind it. */
function limb(sketch: Sketch, from: Joint, to: Joint): Sketch {
	return sketch.each((x, y) => {
		let { far, light } = reach(x, y, from, to);
		if (far > 1.05) return null;
		return far > 0.1 ? "o" : toneOf(light);
	});
}

/** The half width of a figure at each height, between the rows it is given for. */
type Outline = ReadonlyArray<readonly [y: number, half: number]>;

/** The half width of an outline at a height, or null past its ends. */
function halfAt(outline: Outline, y: number): number | null {
	let next = outline.findIndex(([row]) => row >= y);
	if (next === -1 || y < outline[0]![0]) return null;
	let [bottom, wide] = outline[next]!;
	let [top, narrow] = outline[Math.max(0, next - 1)]!;
	return top === bottom ? wide : narrow + ((wide - narrow) * (y - top)) / (bottom - top);
}

/** Carves a body or a robe around a vertical line, with folds that open towards its hem. */
function robe(sketch: Sketch, middle: number, outline: Outline, folds = 0): Sketch {
	return sketch.each((x, y) => {
		let half = halfAt(outline, y);
		let isEnd = half === null;
		half ??= halfAt(outline, y - 1) ?? halfAt(outline, y + 1);
		if (half === null) return null;
		let across = x - middle;
		if (Math.abs(across) > half + 1) return null;
		if (isEnd || Math.abs(across) > half) return "o";
		let light = (-across / half) * 0.85 + 0.12;
		if (folds > 0) {
			let fold = (((across / half + 1) * folds) / 2) % 1;
			if (fold < 0.2) light -= 0.6;
			else if (fold < 0.45) light += 0.3;
		}
		return toneOf(light);
	});
}

/** The base every statue stands on: a plinth, a block and a foot, all wider than the figure. */
function carveBase(sketch: Sketch): Sketch {
	let slab = (y: number, height: number, inset: number) => {
		let width = SIZE.width - inset * 2;
		sketch
			.fill(inset, y, width, height, "o")
			.fill(inset + 1, y + 1, width - 2, height - 2, "a")
			.fill(inset + 1, y + 1, width - 2, 1, "c")
			.fill(inset + 1, y + 2, 3, height - 3, "b")
			.fill(SIZE.width - inset - 6, y + 2, 5, height - 3, "A")
			.fill(inset + 1, y + height - 2, width - 2, 1, "D");
	};
	slab(51, 11, 7);
	sketch.each((x, y) => {
		let isFace = x > 11 && x < 32 && y > 53 && y < 60;
		return isFace && grain(x, y, 301) < 0.06 ? "b" : null;
	});
	slab(60, 6, 4);
	return sketch
		.fill(5, 46, 34, 6, "o")
		.fill(6, 47, 32, 2, "c")
		.fill(6, 49, 32, 2, "a")
		.fill(33, 49, 5, 2, "A");
}

/** Gilds a sign cut in the front of the base. */
function engrave(sketch: Sketch, sign: Grid): Sketch {
	return sketch.stamp(sign, 22 - Math.floor(sign[0]!.length / 2), 53);
}

/** Tyr: broad and bearded in his cloak, his sword raised, and his other arm ending at the wrist. */
function carveTyr(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(
		sketch,
		21.5,
		[
			[17, 8],
			[20, 11],
			[34, 12],
			[46, 13.5],
		],
		5,
	);
	robe(
		sketch,
		21.5,
		[
			[17, 7],
			[24, 7.5],
			[31, 6],
			[36, 7],
			[45, 8],
		],
		3,
	);
	sketch
		.fill(15, 30, 14, 3, "Y")
		.fill(15, 30, 14, 1, "y")
		.fill(20, 29, 4, 5, "y")
		.fill(20, 29, 3, 2, "z");
	limb(sketch, [11.5, 21, 4], [6.5, 29, 3.1]);
	limb(sketch, [6.5, 29, 2.9], [5.5, 33, 2.5]);
	sketch
		.fill(3, 34, 7, 4, "o")
		.fill(4, 34, 5, 2, "y")
		.fill(4, 34, 2, 2, "z")
		.fill(4, 36, 5, 1, "D");
	limb(sketch, [31.5, 21, 4], [37, 25, 3]);
	sketch
		.fill(35, 1, 5, 20, "o")
		.fill(36, 0, 3, 1, "o")
		.fill(36, 1, 1, 19, "c")
		.fill(37, 1, 1, 19, "b")
		.fill(38, 2, 1, 18, "A")
		.fill(32, 19, 11, 4, "o")
		.fill(33, 20, 9, 2, "y")
		.fill(33, 20, 9, 1, "z")
		.fill(35, 28, 5, 4, "o")
		.fill(36, 28, 3, 3, "y");
	limb(sketch, [37.3, 25, 2.4], [37.3, 25.5, 2.4]);
	sketch.stamp(
		[
			".....oo.oooo....",
			"...ooaDobaDboo..",
			"..obDbbDabDaDAo.",
			".obDbcDbbDaADDo.",
			".oyyyyzzyyyyyYo.",
			"obDAbcccbbbaADAo",
			"oaDAoobbbooaDADo",
			"obDAcobbaocaDADo",
			"oaDabbccaaaADDAo",
			"obaDaDDDDDaDDADo",
			"oaDDbDaaADaADDoo",
			".ooDaboooaAADo..",
			"..oobbbaaaAAoo..",
			"...obabaaAaAo...",
			"...obabaAaAAo...",
			"....obabaAAo....",
			".....obaAAo.....",
			"......oooo......",
		],
		14,
		3,
	);
	return engrave(sketch, [
		"....yy....",
		"..yyyyyy..",
		".yy.yy.yy.",
		"....yy....",
		"....yy....",
		"....yy....",
	]);
}

/** Neith: slender, with the tall crown of the north and her bow as high as herself. */
function carveNeith(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(
		sketch,
		21.5,
		[
			[19, 5],
			[21, 7],
			[26, 6],
			[31, 4.6],
			[36, 6.5],
			[46, 8.5],
		],
		3,
	);
	sketch
		.fill(17, 30, 9, 2, "y")
		.fill(17, 30, 5, 1, "z")
		.fill(21, 32, 2, 12, "y")
		.fill(21, 32, 1, 12, "z");
	limb(sketch, [28.5, 22, 2.6], [33, 28, 2.3]);
	limb(sketch, [33, 28, 2.2], [34.5, 25, 2.2]);
	limb(sketch, [14.5, 22, 2.6], [12, 29, 2.3]);
	limb(sketch, [12, 29, 2.2], [17, 33, 2]);
	sketch.each((x, y) => {
		let across = x - (35.5 + 5 * (1 - ((y - 25) / 20) ** 2) - 1.5);
		if (y < 5 || y > 45 || across < -1 || across > 3) return null;
		if (across < 0 || across >= 2) return "o";
		return across < 1 ? "z" : "y";
	});
	sketch.fill(34, 5, 1, 41, "c").fill(33, 5, 1, 17, "o").fill(33, 29, 1, 17, "o");
	limb(sketch, [36.5, 25, 2], [37.5, 25, 2]);
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.fill(14, 11, 4, 11, "o")
		.fill(15, 12, 2, 9, "A")
		.fill(25, 11, 4, 11, "o")
		.fill(26, 12, 2, 9, "D");
	sketch
		.fill(15, 14, 2, 1, "y")
		.fill(15, 18, 2, 1, "y")
		.fill(26, 14, 2, 1, "y")
		.fill(26, 18, 2, 1, "y");
	sketch.stamp(["bccbbbaa", "coobboaa", "bbbcbaaa", ".bbDDaA.", "..baaA.."], 18, 13);
	sketch.stamp(
		[
			"..........oo..",
			".........obAo.",
			".........obAo.",
			".........obAo.",
			".........obAo.",
			"........oobAo.",
			".......oobbAo.",
			"oooooooobbbAo.",
			"obccccbbbbAAo.",
			".obcccbbbbAAo.",
			".obbccbbbaAo..",
			"..oyzzzyyyYo..",
			"..oooooooooo..",
		],
		15,
		0,
	);
	return engrave(sketch, [
		"y........y",
		".yy....yy.",
		"...yyyy...",
		"...yyyy...",
		".yy....yy.",
		"y........y",
	]);
}

/** Kagutsuchi: young, in a wide robe, with fire for hair and a flame in each open hand. */
function carveKagutsuchi(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	burn(sketch, [
		[14.5, 19, 15, 6, -4],
		[28.5, 19, 15, 6, 4],
		[17.5, 16, 14, 7, -2.5],
		[25.5, 16, 14, 7, 2.5],
		[21.5, 16, 16, 10, 0],
	]);
	robe(
		sketch,
		21.5,
		[
			[19, 6],
			[21, 8.5],
			[30, 7],
			[34, 8.5],
			[46, 13],
		],
		5,
	);
	for (let side of [-1, 1]) {
		let at = (across: number) => 21.5 + across * side;
		limb(sketch, [at(8), 22, 3.2], [at(12), 28, 4.2]);
		limb(sketch, [at(12), 28, 4.2], [at(14.5), 31, 4.8]);
		burn(sketch, [
			[at(15), 25, 9, 7, side * -2],
			[at(16), 25, 14, 7, side * 2.5],
		]);
		limb(sketch, [at(15), 26, 2.4], [at(16.5), 25.5, 2.3]);
	}
	for (let step = 0; step < 8; step++) {
		sketch
			.fill(17 + (step >> 1), 20 + step, 2, 1, "D")
			.fill(25 - (step >> 1), 20 + step, 2, 1, "D");
	}
	sketch
		.fill(15, 30, 14, 4, "o")
		.fill(15, 31, 14, 2, "R")
		.fill(15, 31, 9, 1, "r")
		.fill(20, 30, 4, 4, "y");
	limb(sketch, [21.5, 13.5, 5], [21.5, 14.5, 4.6]);
	sketch.stamp(
		[
			"f.rf.fr.f",
			"rfrffrfrr",
			"bbrbbrbaa",
			"bccbbbbaA",
			"coobbooaA",
			"bbbcbbaaA",
			".bbDDDaA.",
			"..bbaaA..",
		],
		17,
		9,
	);
	return engrave(sketch, [
		"....y.....",
		"...yy.y...",
		"..yyyyy...",
		".yyyzyyy..",
		".yyzzzyy..",
		"..yyyyy...",
	]);
}

/** The block nobody has carved yet: rough stone with the marks of a chisel and an offering before it. */
function carveBlock(): Sketch {
	let sketch = new Sketch(SIZE.height, SIZE.width);
	let edge = (y: number) =>
		9.5 + Math.min(2.5, (y - 14) * 0.35) + (grain(y >> 2, 0, 302) - 0.5) * 2.4;
	carveBase(sketch).each((x, y) => {
		let across = x - 21.5;
		let top = 14 + Math.abs(across + 3) * 0.55 + grain(x >> 2, 0, 303) * 2;
		if (y < top || y > 47 || Math.abs(across) > edge(y) + 1) return null;
		if (y < top + 1 || y > 46 || Math.abs(across) > edge(y)) return "o";
		let facet = across + (y - 30) * 0.28;
		if (y < top + 4) return facet < 3 ? "c" : "b";
		if (Math.abs(facet + 3) < 0.7 || Math.abs(facet - 5) < 0.6) return "D";
		let tone = band(
			facet,
			[
				[-3, "b"],
				[5, "a"],
			],
			"A",
		);
		return grain(x >> 1, y >> 1, 304) < 0.1 ? "A" : tone;
	});
	for (let [x, y] of [
		[15, 24],
		[18, 29],
		[23, 22],
		[22, 36],
		[27, 31],
		[14, 38],
	] as const)
		sketch.stamp(["..D", ".Dc", "Dc."], x, y);
	return sketch;
}

/** The statue of each god. */
export const GOD_STATUES: Readonly<Record<GodId, Drawing>> = {
	tyr: { detail: 2, grid: carveTyr().grid(), palette: PALETTE },
	neith: { detail: 2, grid: carveNeith().grid(), palette: PALETTE },
	kagutsuchi: { detail: 2, grid: carveKagutsuchi().grid(), palette: PALETTE },
};

/** What stands on the pedestal at home until a god is chosen. */
export const UNCARVED: Drawing = { detail: 2, grid: carveBlock().grid(), palette: PALETTE };
