/**
 * The Mushroom Marsh: walls of mushrooms as tall as trees, with their gills over the room, a floor of mud with still
 * puddles, boards to cross it, and clusters of bells that light it in pink.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { DoorLook } from "../../strata/doors";
import type { Skin } from "../../strata/walls";
import type { TileSet } from "../../tiles";
import type { StyleLook } from "../look";

import { band, grain, Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import {
	drawScatter,
	drift,
	nameMarks,
	nameSlabs,
	rekey,
	SHADES,
	SHADOWS,
} from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

/** The measures of a mushroom of the wall: its middle, the line of its rim, and half its width and its height. */
interface Cap {
	x: number;
	rim: number;
	half: number;
	tall: number;
	/** The keys of its skin from light to shade, of its spots and of its gills. */
	keys: readonly [light: string, middle: string, dark: string];
	spots: number;
}

/** The key of a cap at a place, or null outside of it. */
function capAt(
	{ half, keys, rim, spots, tall, x: middle }: Cap,
	x: number,
	y: number,
): string | null {
	let across = (x + 0.5 - middle) / half;
	let bow = 1 - across * across;
	if (bow <= 0) return null;
	let top = rim - tall * Math.sqrt(bow);
	let bottom = rim + 2.4 * Math.sqrt(bow);
	if (y < top || y > bottom + 3) return null;
	if (y > bottom) return Math.abs(Math.round(across * 9)) % 2 === 0 ? "V" : "0";
	if (y < top + 1.2 || y > bottom - 1) return "0";
	let [light, middling, dark] = keys;
	let up = (rim - y) / tall;
	for (let [index, [side, high, size]] of (
		[
			[-0.42, 0.42, 3.2],
			[0.14, 0.66, 2.6],
			[0.52, 0.28, 2.8],
			[-0.04, 0.16, 2.2],
		] as const
	).entries()) {
		if (index >= spots) break;
		let far = Math.hypot(((across - side) * half) / size, ((up - high) * tall) / (size * 0.72));
		if (far < 1) return far > 0.62 && across > side ? "y" : "Y";
	}
	let away = across * 0.62 - up * 0.7 + grain(x >> 1, y >> 1, 11) * 0.16;
	return band(
		away,
		[
			[-0.42, light],
			[0.2, middling],
		],
		dark,
	);
}

/** The key across a stem from its lit side to its shaded one, with the threads that run along it. */
function stemAt(share: number, x: number, y: number, isFar: boolean): string {
	if (isFar) return share < 0.3 ? "D" : "E";
	let thread = grain(x >> 1, y >> 3, 12);
	if (share < 0.2) return "T";
	if (share < 0.62) return thread < 0.2 ? "V" : "U";
	return thread > 0.82 ? "U" : "V";
}

/** The far wall: a mushroom to each tile before the ones between them, which stay in the dark. */
function drawFace(salt = 0): Sketch {
	let far: Omit<Cap, "x"> = { rim: 17, half: 15, tall: 15, keys: ["C", "D", "E"], spots: 0 };
	let near: Cap = {
		x: 16,
		rim: 27,
		half: 15.5,
		tall: 21,
		keys: ["A", "B", "C"],
		spots: 2 + (salt % 3),
	};
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 2) return "0";
			return grain(x >> 2, y >> 3, 13) > 0.7 ? "E" : "X";
		})
		.each((x, y) => {
			let off = Math.min(x + 0.5, TILE - 0.5 - x);
			if (y > 18 && off < 6) return off > 5 ? "0" : stemAt(x > 16 ? 0.2 : 0.7, x, y, true);
			return null;
		})
		.each((x, y) => capAt({ ...far, x: 0 }, x, y) ?? capAt({ ...far, x: TILE }, x, y))
		.each((x, y) => {
			let half = 5.4 + Math.max(0, y - 50) * 0.34 + Math.sin(y / 5 + salt) * 0.5;
			let off = x + 0.5 - 16;
			if (y < 27 || Math.abs(off) > half) return null;
			if (Math.abs(off) > half - 1.1) return "0";
			if (y === 39 || y === 40) return y === 39 ? "T" : "V";
			if (y === 41) return "0";
			return stemAt((off + half) / (half * 2), x, y, false);
		})
		.each((x, y) => capAt(near, x, y))
		.each((x, y) => {
			let mound = 60 - Math.round(drift(x, 0, 0) * 5 + grain(x >> 1, 0, 14) * 2);
			if (y < mound) return null;
			if (y === mound || y === 63) return "0";
			if (y === mound + 1) return "n";
			return grain(x >> 1, y, 15) > 0.5 ? "m" : "M";
		});
}

/** The oldest one, whose stem is as thick as a wall and holds shelves of smaller ones. */
function drawPost(): Sketch {
	let sketch = drawFace()
		.each((x, y) => {
			let half = 11 + Math.max(0, y - 52) * 0.4;
			let off = x + 0.5 - 16;
			if (y < 18 || y > 62 || Math.abs(off) > half) return null;
			if (Math.abs(off) > half - 1.1) return "0";
			return stemAt((off + half) / (half * 2), x, y, false);
		})
		.each((x, y) =>
			capAt({ x: 16, rim: 22, half: 16, tall: 19, keys: ["H", "I", "J"], spots: 4 }, x, y),
		);
	for (let [middle, rim, half] of [
		[9, 38, 7],
		[23, 47, 8],
	] as const)
		sketch.each((x, y) => {
			let across = (x + 0.5 - middle) / half;
			let up = (rim - y) / (half * 0.62);
			if (Math.abs(across) >= 1 || up > Math.sqrt(1 - across * across) || y > rim + 1) return null;
			if (y === rim + 1 || up > Math.sqrt(1 - across * across) - 0.28) return "0";
			if (y === rim) return "T";
			return across < 0 ? "H" : "I";
		});
	return sketch;
}

/** A hollow in the thick stem, where a cluster of bells grows. */
function drawHollow(): Sketch {
	return drawPost()
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 7.6, (y - 44) / 11);
			if (far > 1.18 || y > 55) return null;
			if (far > 1) return x < 15 ? "V" : "T";
			return far > 0.88 ? "0" : "Z";
		})
		.stamp(
			[".222..", "22112.", "33333.", "..1...", "..1.2.", "..1222", "..1.1.", "..1.1."],
			12,
			43,
		);
}

/** What the walls are made of: seen from the side, the caps of the row stand one behind the other. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0) return "0";
		let joint = along % 16;
		if (joint === 15) return "0";
		if (distance < 6)
			return joint < 5 || joint > 10 ? "Z" : (["U", "V", "V"][(joint - 5) >> 1] ?? "V");
		if (distance === 6) return "0";
		let spot = Math.hypot(joint - 7, distance - 12) < 2.2;
		if (spot) return "y";
		if (distance > 15) return "J";
		if (joint < 4) return "G";
		return joint < 11 ? "H" : "I";
	},
	trim: (distance, along) => {
		if (distance < 1) return "0";
		if (distance > 7) return null;
		if (distance === 7) return "0";
		let shade = grain(along >> 1, distance >> 1, 16);
		if (distance < 3) return shade > 0.7 ? "G" : "H";
		return shade > 0.5 ? "I" : "J";
	},
	sway: (along) => Math.abs(Math.sin((along / TILE) * Math.PI * 2)) * 3,
	dimmed: { G: "H", H: "I", I: "J", U: "V", y: "I" },
	jamb: (across, y) => {
		let edge = 9 + Math.round(Math.sin(y / 7) * 1.2) + (y > 52 ? (y - 52) >> 1 : 0);
		if (y < 2) return null;
		if (y < 13) {
			let cap = 17 - Math.max(0, 7 - y) * 1.6;
			if (across > cap) return null;
			if (across > cap - 1.2 || y === 2 || y === 12) return "0";
			if (y > 9) return "I";
			return (across + y) % 9 < 3 ? "Y" : "H";
		}
		if (across > edge) return null;
		if (across === edge || across === 0 || y === 63) return "0";
		return stemAt(across / edge, across, y, false);
	},
	beyond: "X",
};

/** The floor: mud that keeps the shape of what crossed it, and still water where it sinks. */
function drawMud(salt: number): Grid {
	let isPool = salt % 3 === 0;
	return new Sketch()
		.each((x, y) => {
			let height = drift(x, y, salt);
			let chance = grain(x, y, salt + 17);
			if (height > 0.62) return chance > 0.9 ? "b" : "e";
			if (height < 0.32) return chance > 0.94 ? "a" : "c";
			let ripple = (y * 2 + Math.round(Math.sin(x / 4 + salt) * 3) + 64) % 13 === 0;
			if (ripple && chance > 0.35) return "c";
			return chance > 0.985 ? "b" : "a";
		})
		.each((x, y) => {
			if (!isPool) return null;
			let far = Math.hypot((x - 16) / (9 + (salt % 4)), (y - 16) / (5.6 + (salt % 3)));
			far += (drift(x, y, salt + 3) - 0.45) * 0.5;
			if (far > 1) return far < 1.14 && y > 16 ? "b" : null;
			if (far > 0.86) return y < 16 ? "d" : "k";
			if ((y === 13 && x > 11 && x < 17) || (y === 18 && x > 17 && x < 22)) return "l";
			return "k";
		})
		.tile();
}

/** The way through a door: boards laid over the mud. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [along, across] = isTurned ? [y, x] : [x, y];
			let line = across % 11;
			let inset = grain(across / 11, isTurned ? 1 : 0, 18) * 3;
			if (line > 8 || along < inset || along > TILE - 1 - inset) return "c";
			if (line === 8) return "d";
			if (line === 0) return "p";
			return grain(along >> 3, line, 19) < 0.26 ? "r" : "q";
		})
		.tile();
}

/** A cluster of bells that glow, by the middle of the foot of each one, its half width and its height. */
function drawBells(
	bells: ReadonlyArray<readonly [middle: number, foot: number, half: number, tall: number]>,
): Grid {
	let sketch = new Sketch();
	for (let [middle, foot, half, tall] of bells) {
		let rim = foot - Math.round(tall * 0.45);
		sketch.fill(middle - 2, rim, 4, foot - rim + 1, "0").fill(middle - 1, rim, 2, foot - rim, "1");
		sketch.each((x, y) => {
			let off = Math.abs(x + 0.5 - middle);
			let up = (rim + 1 - y) / (tall * 0.75);
			if (up < 0 || up > 1) return null;
			let wide = half * Math.sqrt(1 - up ** 1.6) + (up < 0.2 ? 1 : 0);
			if (off > wide) return null;
			if (off > wide - 1.1 || up < 0.06) return "0";
			if (up < 0.24) return "1";
			return x < middle ? "2" : "3";
		});
	}
	return sketch.tile();
}

/** A mushroom in the middle of the room, whose cap is as wide as the tile it stands on. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let off = x + 0.5 - 16;
			let half = 6.4 + Math.max(0, y - 44) * 0.36;
			if (y < 24 || y > 63 || Math.abs(off) > half) return null;
			let gap = y > 58 && Math.abs(Math.sin(x * 0.6)) < (y - 58) / 9;
			if (gap) return null;
			if (Math.abs(off) > half - 1.1 || y === 63) return "0";
			if (y > 36 && y < 40) return ["T", "V", "0"][y - 37]!;
			return stemAt((off + half) / (half * 2), x, y, false);
		})
		.each((x, y) =>
			capAt({ x: 16, rim: 27, half: 16, tall: 23, keys: ["G", "H", "I"], spots: 4 }, x, y),
		);
}

/** The dark past the walls, with the edges of caps too far to see whole. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 20) > 0.992 ? "Y" : "X";
			let far = Math.hypot(x - 8 * index, (y - 22) * 1.4);
			return far > 10 && far < 11.6 && y < 22 ? "F" : "X";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let button: Grid = [".00..", "0GH0.", "0HI0.", ".TV..", ".00.."];
	let pair: Grid = ["...00..", ".00GH0.", "0GH0I0.", "0HI0V..", ".TV.0..", ".00...."];
	let reed: Grid = ["n..n", "n.n.", ".nn.", ".mm.", ".M.."];
	let bubble: Grid = [".l.", "lkl", ".l."];
	let spore: Grid = [".4.", "454", ".4."];
	return {
		...nameSlabs((_sides, _tone, salt) => drawMud(salt)),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks(
			"crack",
			CRACKS.map((crack) => rekey(crack, { d: "d", b: "e" })),
		),
		...nameMarks("moss", [
			drawScatter([
				[reed, 5, 4],
				[reed, 10, 6],
				[button, 18, 7],
			]),
			drawScatter([
				[pair, 6, 17],
				[button, 16, 21],
				[reed, 23, 15],
			]),
			drawScatter([
				[reed, 4, 22],
				[reed, 9, 24],
				[pair, 17, 22],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[bubble, 7, 8],
				[bubble, 12, 11],
				[spore, 23, 20],
			]),
			drawScatter([
				[spore, 6, 21],
				[bubble, 20, 9],
			]),
			drawScatter([
				[spore, 11, 12],
				[spore, 22, 24],
				[bubble, 16, 19],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawHollow()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawBells([
			[8, 27, 4, 11],
			[25, 28, 3, 8],
			[17, 27, 6, 19],
		]),
		"vein-1": drawBells([
			[22, 26, 5, 17],
			[11, 28, 5, 12],
			[28, 29, 3, 7],
		]),
		"vein-2": drawBells([
			[13, 25, 6, 16],
			[23, 28, 4, 12],
			[6, 28, 3, 7],
		]),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: violet and blue caps on pale stems, over mud the color of wine. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fff0ff",
	2: "#ff9cf0",
	3: "#c850c8",
	4: "#58b8b0",
	5: "#c8fff0",
	a: "#46364a",
	b: "#6c5468",
	c: "#3a2c40",
	d: "#241c2c",
	e: "#50405a",
	f: "#8c7088",
	k: "#2c4c60",
	l: "#78b0b8",
	p: "#a08468",
	q: "#786050",
	r: "#5c4844",
	A: "#c890e0",
	B: "#9860bc",
	C: "#6c4090",
	D: "#4c3068",
	E: "#302048",
	F: "#342848",
	G: "#80c0e0",
	H: "#5088b8",
	I: "#385c90",
	J: "#283c68",
	T: "#fff0d8",
	U: "#d8c0b0",
	V: "#947c88",
	X: "#18121f",
	Y: "#ffe8f8",
	y: "#d0a8d8",
	Z: "#100c18",
	m: "#5c7058",
	n: "#8ca070",
	M: "#3c5048",
};

/** Its doors: caps laid over each other like shingles, each with its spot. */
const DOOR: DoorLook = {
	repeats: true,
	leaf: (x, y) => {
		let row = Math.floor(y / 11);
		let across = ((x + (row % 2) * 8) % 16) - 7.5;
		let down = (y % 11) - 11 + Math.sqrt(Math.max(0, 81 - across * across)) * 1.15;
		if (down < 0 || Math.abs(across) > 7) return "0";
		if (down < 1.4) return "h";
		if (Math.hypot(across + 1.5, (y % 11) - 6.5) < 1.8) return "w";
		return across > 2.5 ? "d" : "m";
	},
	colors: { 0: "#14111d", h: "#80c0e0", m: "#5088b8", d: "#385c90", w: "#ffe8f8" },
};

/** The look of the marsh. */
export const MARSH_LOOK: StyleLook = {
	door: DOOR,
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#0e2322", strength: 0.95 },
			vein: {
				reach: [
					[24, 1],
					[31, 0.7],
					[38, 0.4],
					[45, 0.18],
				],
				tint: "#ff70e0",
				rings: [
					[9, 0.24],
					[18, 0.14],
					[30, 0.08],
				],
				pace: 0.14,
			},
			floor: null,
		},
	}),
};
