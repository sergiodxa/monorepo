/**
 * The chisel of the statues: one stone, one base and one size for every god, and the limbs and the robes
 * they are all carved with, whichever way they look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "./sprite";

import { FIRE_COLORS } from "./fire";
import { band, grain, Sketch } from "./sketch";

/** The size of a statue with its base, in pixels of the drawing. */
export const SIZE = { width: 44, height: 66 } as const;

/** Pale stone from light to dark, gold, and what only some have: fire, the ice of Skadi and lightning. */
export const STATUE_COLORS: Palette = {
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
	i: "#a8e4ff",
	I: "#4f9fd8",
	l: "#fff6a8",
	L: "#ffd23c",
};

/** A point of a statue, with how thick the stone is there. */
export type Joint = readonly [x: number, y: number, radius: number];

/** The key of the stone by how much it faces the light, from -1 to 1. */
export function toneOf(light: number): string {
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
export function limb(sketch: Sketch, from: Joint, to: Joint): Sketch {
	return sketch.each((x, y) => {
		let { far, light } = reach(x, y, from, to);
		if (far > 1.05) return null;
		return far > 0.1 ? "o" : toneOf(light);
	});
}

/** The half width of a figure at each height, between the rows it is given for. */
export type Outline = ReadonlyArray<readonly [y: number, half: number]>;

/** The half width of an outline at a height, or null past its ends. */
function halfAt(outline: Outline, y: number): number | null {
	let next = outline.findIndex(([row]) => row >= y);
	if (next === -1 || y < outline[0]![0]) return null;
	let [bottom, wide] = outline[next]!;
	let [top, narrow] = outline[Math.max(0, next - 1)]!;
	return top === bottom ? wide : narrow + ((wide - narrow) * (y - top)) / (bottom - top);
}

/** Carves a body or a robe around a vertical line, with folds that open towards its hem. */
export function robe(sketch: Sketch, middle: number, outline: Outline, folds = 0): Sketch {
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
export function carveBase(sketch: Sketch): Sketch {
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
export function engrave(sketch: Sketch, sign: Grid): Sketch {
	return sketch.stamp(sign, 22 - Math.floor(sign[0]!.length / 2), 53);
}

/** The crown that Hecate's three faces share, open towards its top, with the moon over it. */
export const HECATE_CROWN: Grid = [
	"......yy....yy......",
	"......zy....zy......",
	"......ozy..zyo......",
	".......ozzzyo.......",
	".ooooooooooooooooo..",
	"oczccbzbbbbzbaazaAo.",
	".occcbbbbbbbbaaaAo..",
	".oyzzzyyyyyyyyyYYo..",
	"..ooooooooooooooo...",
];

/** A face seen from the front, with its hair or helmet left to whoever carves it. */
export const FACE: Grid = ["bccbbbaa", "coobbooa", "bbbcbbaa", ".bbDDaA.", "..baaA.."];
