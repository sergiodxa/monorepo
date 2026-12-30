/**
 * What the last screen of an only life is made of: the gravestone, the candle and the flowers someone left
 * by it, the character lying with their eyes shut, and the pale copy of them that the light takes away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Likeness } from "~/app/services/game/look";

import type { Outfit } from "../hero";
import type { Drawing } from "../item";
import type { Grid, Palette } from "../sprite";

import { FIRE_COLORS } from "../fire";
import { heroFrames, heroPalette } from "../hero";
import { grain, Sketch } from "../sketch";
import { enlarge } from "../sprite";
import { mixPaint } from "../strata/kit";

/** A drawing with twice the detail of a figure, as every place has. */
type Piece = Pick<Drawing, "grid" | "palette">;

/** The letters carved on the stone, two pixels thick. */
const LETTERS: ReadonlyArray<Grid> = [
	["ddddd.", "dddddd", "dd..dd", "dd..dd", "ddddd.", "ddddd.", "dd.dd.", "dd..dd", "dd..dd"],
	["dd", "dd", "dd", "dd", "dd", "dd", "dd", "dd", "dd"],
	["ddddd.", "dddddd", "dd..dd", "dd..dd", "dddddd", "ddddd.", "dd....", "dd....", "dd...."],
];

/** The size of the gravestone, with the step it stands on. */
const STONE = { width: 46, height: 58, step: 8 } as const;

/** Stone lit from the left, with moss at its foot. */
const STONE_COLORS: Palette = {
	0: "#14101c",
	w: "#ccd2e2",
	a: "#a8aec4",
	b: "#868ca6",
	c: "#626884",
	d: "#33374c",
	m: "#4c7048",
	M: "#38543c",
};

/** The body of the stone, whose upper edge is round. */
function carveStone(sketch: Sketch): Sketch {
	let middle = (STONE.width - 1) / 2;
	let foot = STONE.height - STONE.step;
	return sketch.each((x, y) => {
		let across = Math.abs(x - middle);
		let top = across < 6 ? 0 : ((across - 6) / 3.4) ** 2.1;
		if (across > 18.5 || y < top || y >= foot) return null;
		if (across > 17.5 || y < top + 1.2) return "0";
		if (y < top + 2.6 || x < 7) return "w";
		if (x < 9) return "a";
		if (x > 37) return "c";
		let isRim = across > 13.4 || y < top + 5.6;
		let isGroove = !isRim && (across > 12.4 || y < top + 6.6);
		if (isGroove) return "c";
		if (y > foot - 7 - grain(x >> 1, 0, 411) * 6) return grain(x, y, 412) < 0.5 ? "m" : "M";
		return grain(x >> 1, y >> 1, 413) < 0.12 ? "c" : "b";
	});
}

/** The step under the stone, a little wider than it. */
function layStep(sketch: Sketch): Sketch {
	let top = STONE.height - STONE.step;
	return sketch.each((x, y) => {
		if (y < top) return null;
		if (y === top || y === STONE.height - 1 || x === 0 || x === STONE.width - 1) return "0";
		if (y === top + 1) return "w";
		if (y > top + 4) return "c";
		return grain(x >> 1, y, 414) < 0.2 ? "m" : "b";
	});
}

/** Draws the gravestone, with its letters lit along the edge the light reaches. */
function drawStone(): Piece {
	let sketch = layStep(carveStone(new Sketch(STONE.height, STONE.width)));
	let x = 14;
	for (let letter of LETTERS) {
		let light = letter.map((row) => row.replaceAll("d", "a"));
		sketch.stamp(light, x + 1, 17).stamp(letter, x, 16);
		x += letter[0]!.length + 2;
	}
	sketch.fill(16, 29, 14, 1, "c").fill(16, 30, 14, 1, "a");
	return { grid: sketch.grid(), palette: STONE_COLORS };
}

/** The gravestone. */
export const GRAVESTONE = drawStone();

/** The wax of the candle, in its small dish. */
const WAX: Grid = [
	"....oo....",
	"...owwo...",
	"...owvo...",
	"...owvo...",
	"...owvo...",
	"...owvo...",
	"..oowvoo..",
	".ogowvogo.",
	"oggggggggo",
	".oGGGGGGo.",
	"..oooooo..",
];

/** The moments of its flame. */
const FLAMES: ReadonlyArray<Grid> = [
	["....R.....", "....r.....", "...rfr....", "...rwr....", "...rwf....", "....f....."],
	["..........", "....r.....", "....fr....", "...rwr....", "...fwr....", "....f....."],
	[".....R....", "....r.....", "....fr....", "...rwf....", "...rwr....", "....f....."],
	["..........", "....Rr....", "...rfr....", "...rwf....", "...rwr....", "....f....."],
];

/** The candle in each moment of its flame. */
export const CANDLES: ReadonlyArray<Piece> = FLAMES.map((flame) => ({
	grid: [...flame, ...WAX],
	palette: { ...FIRE_COLORS, o: "#1d1626", w: "#fff8e4", v: "#dcc8a8", g: "#b08848", G: "#6c4c2c" },
}));

/** A handful of white flowers left before the stone. */
export const FLOWERS: Piece = {
	grid: [
		"...ww.....ww....",
		"..wwyw...wwyw...",
		"...ww.ww..ww.ww.",
		"..g..wwyw.g.wwyw",
		"...g..ww..g..ww.",
		"....gg.g.g.gg...",
		"......gggGg.....",
		".....GgG.gG.....",
		"....G..G...G....",
	],
	palette: { w: "#eef0ff", y: "#f0c860", g: "#58884c", G: "#38583c" },
};

/**
 * Shuts the eyes of a figure seen from the front. The white and the pupil above the color of each eye turn to
 * skin, and the row of the color becomes the line of the lashes.
 */
export function shutEyes(grid: Grid): string[] {
	let shut = grid.map((row) => Array.from(row));
	for (let [y, row] of grid.entries()) {
		for (let [x, key] of Array.from(row).entries()) {
			if (key !== "e") continue;
			let above = shut[y - 1]!;
			shut[y]![x] = "o";
			above[x] = "s";
			for (let side of [x - 1, x + 1]) {
				if (row[side] !== "w" && above[side] !== "w") continue;
				shut[y]![side] = "o";
				above[side] = "s";
			}
		}
	}
	return shut.map((row) => row.join(""));
}

/** Lays a standing figure on its back, with the head to the left. */
export function layDown(grid: Grid): string[] {
	let width = grid[0]!.length;
	return Array.from({ length: width }, (_, y) => grid.map((row) => row[width - 1 - y]!).join(""));
}

/** The key of the bright line around a spirit. */
const EDGE = "~";

/** Draws a line one pixel wide around a figure, in a grid that has room for it. */
function outlined(grid: Grid): string[] {
	let width = grid[0]!.length + 2;
	let empty = ".".repeat(width);
	let wide = [empty, ...grid.map((row) => `.${row}.`), empty];
	let isFull = (x: number, y: number) => (wide[y]?.[x] ?? ".") !== ".";
	return wide.map((row, y) =>
		Array.from(row, (key, x) => {
			if (key !== ".") return key;
			let isBeside = isFull(x - 1, y) || isFull(x + 1, y) || isFull(x, y - 1) || isFull(x, y + 1);
			return isBeside ? EDGE : ".";
		}).join(""),
	);
}

/** How light a color is, from 0 to 1. */
function lightnessOf(paint: string): number {
	let [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => Number.parseInt(paint.slice(at, at + 2), 16));
	return (0.3 * r + 0.55 * g + 0.15 * b) / 255;
}

/** The colors of a spirit: what was dark is pale blue and what was light is nearly white, with a hint of its own. */
export function paleOf(palette: Palette): Palette {
	let pale = Object.entries(palette).map(([key, paint]) => {
		let light = mixPaint("#5470b4", "#f8fcff", lightnessOf(paint) ** 0.6);
		return [key, mixPaint(light, paint, 0.16)];
	});
	return { ...Object.fromEntries(pale), [EDGE]: "#e8f6ff" };
}

/** The character as the last screen shows them. */
export interface Departed {
	/** Lying where they fell. */
	body: Piece;
	/** What leaves the body, standing. */
	spirit: Piece;
}

/** Draws the character as they are, with the clothes they wear, at rest. */
export function drawDeparted(look: Likeness, outfit: Outfit): Departed {
	let standing = shutEyes(heroFrames(look, outfit).walk.down[0]!);
	let palette = heroPalette(look, outfit);
	return {
		body: { grid: enlarge(layDown(standing)), palette },
		spirit: { grid: enlarge(outlined(standing)), palette: paleOf(palette) },
	};
}
