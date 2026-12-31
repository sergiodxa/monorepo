/**
 * The Loom: trees wrapped in silk from the root up, with cocoons hanging between them, a floor of cold slate under
 * loose threads, and sacs of eggs that light it in amber.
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

/** A cocoon hanging from a thread: its middle, where it starts, half its width and its length. */
interface Cocoon {
	x: number;
	top: number;
	half: number;
	tall: number;
}

/** The key of something wound in silk, from its lit side to its shaded one, with the turns of the thread across it. */
function woundAt(share: number, y: number, salt = 0): string {
	let turn = (y + Math.round(share * 5) + salt * 3) % 6;
	if (turn === 0) return share < 0.7 ? "C" : "D";
	let key = band(
		share,
		[
			[0.24, "A"],
			[0.62, "B"],
		],
		"C",
	);
	return turn === 1 && share > 0.2 && share < 0.5 ? "A" : key;
}

/** The key of a cocoon at a place, or null outside of it. */
function cocoonAt({ half, tall, top, x: middle }: Cocoon, x: number, y: number): string | null {
	let along = (y - top) / tall;
	let off = x + 0.5 - middle;
	if (along < 0) return Math.abs(off) < 1 ? "B" : null;
	if (along > 1) return null;
	let wide = half * Math.sin(Math.PI * (0.06 + along * 0.9)) ** 0.7 * (0.72 + along * 0.4);
	if (Math.abs(off) > wide) return null;
	if (Math.abs(off) > wide - 1.1 || along > 0.96) return "0";
	return woundAt((off + wide) / (wide * 2), y, middle);
}

/** Threads sagging from one tree to the next, more of them near the top. */
function threadAt(x: number, y: number): string | null {
	let across = (x + 0.5) / TILE;
	let sag = 1 - (across * 2 - 1) ** 2;
	for (let [from, deep] of [
		[3, 7],
		[9, 9],
		[17, 10],
		[29, 8],
	] as const)
		if (Math.abs(y - from - sag * deep) < 0.6) return "C";
	return null;
}

/** The far wall: half a wrapped tree at each side, the dark between them and what hangs there. */
function drawFace(cocoons: ReadonlyArray<Cocoon> = []): Sketch {
	let sketch = new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 2) return "0";
			let isFar = Math.abs(x - 16) < 5 + Math.sin(y / 9) * 1.4;
			return isFar && grain(x >> 1, y >> 3, 31) > 0.24 ? "E" : "X";
		})
		.each((x, y) => (y > 2 && y < 50 ? threadAt(x, y) : null));
	for (let cocoon of cocoons) sketch.each((x, y) => (y > 3 ? cocoonAt(cocoon, x, y) : null));
	return sketch
		.each((x, y) => {
			if (y < 2) return null;
			let half = 7.4 + Math.max(0, y - 48) * 0.36 + Math.max(0, 12 - y) * 0.24;
			let off = x < 16 ? x : x - TILE;
			if (Math.abs(off) > half) return null;
			if (Math.abs(off) > half - 1.1) return "0";
			return woundAt((off + half) / (half * 2), y);
		})
		.each((x, y) => {
			let drift = 58 - Math.round(Math.cos((x / TILE) * Math.PI * 2) * 3);
			if (y < drift) return null;
			if (y === drift || y === 63) return "0";
			if (y === drift + 1) return "A";
			return grain(x >> 1, y, 32) > 0.55 ? "C" : "D";
		});
}

/** The oldest tree, as wide as its tile, with a face of the forest's still showing through the silk. */
function drawPost(): Sketch {
	return drawFace().each((x, y) => {
		let half = 12.6 + Math.max(0, y - 50) * 0.24;
		let off = x + 0.5 - 16;
		if (y < 2 || y > 62 || Math.abs(off) > half) return null;
		if (Math.abs(off) > half - 1.1) return "0";
		let isBare = Math.hypot(off / 5, (y - 14) / 7) < 1;
		if (isBare) return grain(x >> 1, y >> 2, 33) > 0.5 ? "I" : "J";
		return woundAt((off + half) / (half * 2), y, 1);
	});
}

/** A hollow in the old tree, full of eggs. */
function drawHollow(): Sketch {
	return drawPost()
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 8.4, (y - 42) / 11);
			if (far > 1.16) return null;
			if (far > 1) return x < 15 ? "C" : "A";
			return far > 0.88 ? "0" : "Z";
		})
		.each((x, y) => eggAt(x, y - 20));
}

/** Where the eggs of a sac sit in a tile, by the middle of each and its size. */
const EGGS = [
	[11, 26, 4],
	[20, 26, 4.4],
	[15.4, 20, 4.4],
	[10, 19, 2.6],
	[22, 19, 3],
] as const;

/** The key of a sac of eggs at a place of a tile, or null outside of it. */
function eggAt(x: number, y: number): string | null {
	let found: string | null = null;
	for (let [middle, down, size] of EGGS) {
		let off = x + 0.5 - middle;
		let far = Math.hypot(off, y + 0.5 - down) / size;
		if (far > 1) continue;
		if (far > 0.8) found = "0";
		else if (Math.hypot(off + size * 0.3, y + 0.5 - down + size * 0.3) < size * 0.4) found = "1";
		else found = far < 0.5 ? "2" : "3";
	}
	return found;
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: () => drawFace(),
	side: (distance, along) => {
		if (distance === 0) return "0";
		let joint = along % 16;
		let bulge = Math.round(Math.sin(((joint + 0.5) / 16) * Math.PI) * 2.4);
		if (joint === 15 || distance === 14 + bulge) return "0";
		if (distance > 14 + bulge) return "X";
		if (distance < 3) return joint < 8 ? "A" : "C";
		return woundAt((joint + 1) / 17, distance + (joint >> 1));
	},
	trim: (distance, along) => {
		if (distance < 1) return "0";
		if (distance > 7) return null;
		if (distance === 7) return "0";
		let shade = grain(along >> 1, distance >> 1, 34);
		if (distance < 3) return shade > 0.6 ? "A" : "B";
		return shade > 0.5 ? "C" : "D";
	},
	sway: (along) => Math.abs(Math.sin((along / TILE) * Math.PI)) * 3,
	dimmed: { A: "B", B: "C", C: "D", D: "E" },
	jamb: (across, y) => {
		let edge = 10 + Math.round(Math.sin(y / 6) * 1.2) + (y > 52 ? (y - 52) >> 1 : 0);
		if (y < 2 || across > edge) return null;
		if (across === edge || across === 0 || y === 63) return "0";
		return woundAt(across / edge, y, 2);
	},
	beyond: "X",
};

/** The floor: slate in wide, uneven plates, with threads that fell on it. */
function drawSlate(salt: number): Grid {
	let sketch = new Sketch().each((x, y) => {
		let height = drift(x, y, salt + 5);
		let chance = grain(x, y, salt + 35);
		if (height > 0.64) return chance > 0.93 ? "b" : "e";
		if (height < 0.3) return chance > 0.95 ? "a" : "c";
		return chance > 0.985 ? "b" : "a";
	});
	let threads = salt % 3;
	for (let index = 0; index < threads; index++) {
		let from = 4 + ((salt * 7 + index * 13) % 22);
		let lean = ((salt + index) % 5) - 2;
		sketch.each((x, y) => {
			if (x < 3 + index * 4 || x > 27 - index * 3) return null;
			let line = from + (lean * (x - 16)) / 9 + Math.sin(x / 5 + salt) * 1.6;
			if (Math.round(line) !== y) return null;
			return grain(x, 0, salt + 36) > 0.22 ? "k" : null;
		});
	}
	return sketch.tile();
}

/** The way through a door: silk trodden flat, woven across. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [along, across] = isTurned ? [y, x] : [x, y];
			if (along < 1 || along > TILE - 2) return "d";
			let isOver = ((along >> 2) + (across >> 2)) % 2 === 0;
			let place = isOver ? across % 4 : along % 4;
			if (place === 3) return "r";
			return place === 0 && isOver ? "p" : "q";
		})
		.tile();
}

/** A sac of eggs that glows, held to the floor by its threads. */
function drawSac(index: number): Grid {
	let shift = [0, 3, -3][index]!;
	return new Sketch()
		.each((x, y) => {
			let off = Math.abs(x + 0.5 - 16 - shift);
			let reach = 13 - Math.abs(29 - y) * 0.8;
			if (y < 14 || off > reach) return null;
			return (Math.round(off * 1.4) + y) % 5 === 0 ? "B" : null;
		})
		.each((x, y) => (x - shift < 0 || x - shift >= TILE ? null : eggAt(x - shift, y)))
		.tile();
}

/** In the middle of the room, a cocoon larger than whoever is looking at it, standing on its own threads. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 44 || y > 63) return null;
			let off = Math.abs(x + 0.5 - 16);
			let reach = 7 + (y - 44) * 0.46;
			if (off > reach) return null;
			let isRoot = (Math.round((off / reach) * 12) + 1) % 4 === 0;
			if (y > 61) return off < reach - 1 ? "0" : null;
			return isRoot || off > reach - 1.2 ? "B" : "D";
		})
		.each((x, y) => {
			let along = (y - 1) / 57;
			let off = x + 0.5 - 16;
			if (along < 0 || along > 1) return null;
			let belly =
				along < 0.62 ? (along / 0.62) ** 0.78 : Math.sqrt(1 - ((along - 0.62) / 0.42) ** 2);
			let wide = 1.4 + 13.4 * belly;
			if (Math.abs(off) > wide) return null;
			if (Math.abs(off) > wide - 1.1 || along < 0.02 || along > 0.98) return "0";
			let turn = Math.abs(((y * 2 + off * 1.1 + 80) % 22) - 11);
			let cross = Math.abs(((y * 2 - off * 1.1 + 80) % 22) - 11);
			if (turn < 1 || cross < 1) return off > wide * 0.3 ? "D" : "C";
			if (turn < 2.2) return off > wide * 0.5 ? "C" : "A";
			return woundAt((off + wide) / (wide * 2), 2, 1);
		});
}

/** The dark past the walls, with a thread or two too far to follow. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 37) > 0.992 ? "D" : "X";
			let line = 8 + index * 5 + (x * (index === 1 ? 6 : -9)) / TILE;
			return Math.round(line) === y ? "F" : "X";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let ball: Grid = [".00..", "0AB0.", "0BC0.", ".00..", "...B."];
	let bundle: Grid = [".000..", "0ABC0.", "0CBB0.", "0ABC0.", ".000..", "....BB"];
	let tuft: Grid = ["A..B.A", ".A.B.B", "..BAB.", ".BCCB."];
	let wing: Grid = [".kk..", "klk..", ".kkk.", "...k."];
	let leaf: Grid = [".i.", "ij.", "j.."];
	return {
		...nameSlabs((_sides, _tone, salt) => drawSlate(salt)),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks(
			"crack",
			CRACKS.map((crack) => rekey(crack, { d: "d", b: "e" })),
		),
		...nameMarks("moss", [
			drawScatter([
				[tuft, 4, 5],
				[ball, 18, 8],
			]),
			drawScatter([
				[bundle, 7, 17],
				[tuft, 18, 21],
			]),
			drawScatter([
				[tuft, 5, 22],
				[ball, 18, 21],
				[leaf, 25, 14],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[wing, 7, 8],
				[leaf, 22, 19],
			]),
			drawScatter([
				[leaf, 6, 20],
				[wing, 20, 9],
			]),
			drawScatter([
				[leaf, 11, 11],
				[wing, 20, 22],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace([{ x: 16, top: 16, half: 6.4, tall: 28 }])),
		...halves("face-1", drawFace()),
		...halves(
			"face-2",
			drawFace([
				{ x: 12.6, top: 24, half: 4, tall: 17 },
				{ x: 20.4, top: 13, half: 4.2, tall: 18 },
			]),
		),
		...halves("face-3", drawFace([{ x: 17, top: 27, half: 5.4, tall: 22 }])),
		...halves("post", drawPost()),
		...halves("niche", drawHollow()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawSac(0),
		"vein-1": drawSac(1),
		"vein-2": drawSac(2),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: silk between white and lilac, over slate as blue as the night. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fff8d8",
	2: "#ffcc68",
	3: "#d07830",
	a: "#2c3850",
	b: "#50607c",
	c: "#222c42",
	d: "#161c2e",
	e: "#36445e",
	f: "#7888a4",
	i: "#94603c",
	j: "#603c34",
	k: "#64749a",
	l: "#a0b0cc",
	p: "#b0b4d0",
	q: "#8488ac",
	r: "#585c84",
	A: "#f4f4ff",
	B: "#bcc0e0",
	C: "#8488b4",
	D: "#545884",
	E: "#2c3050",
	F: "#30365a",
	I: "#54443c",
	J: "#3c3034",
	T: "#ffffff",
	X: "#11142a",
	Z: "#0a0c18",
};

/** Its doors: sheets of silk drawn tight, with the thread running to the middle. */
const DOOR: DoorLook = {
	repeats: true,
	leaf: (x, y) => {
		let across = (x % 32) - 15.5;
		let down = (y % 32) - 15.5;
		let far = Math.hypot(across, down);
		let turn = (Math.atan2(down, across) / Math.PI) * 4;
		if (Math.abs(turn - Math.round(turn)) * far < 0.7) return "h";
		if (Math.round(far + Math.cos(turn * Math.PI * 2) * 0.9) % 5 === 0) return "w";
		return (x + y) % 9 < 4 ? "m" : "d";
	},
	colors: { 0: "#11142a", h: "#bcc0e0", m: "#545884", d: "#444870", w: "#f4f4ff" },
};

/** The look of the Loom. */
export const LOOM_LOOK: StyleLook = {
	door: DOOR,
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#0f1e2c", strength: 0.95 },
			vein: {
				reach: [
					[24, 1],
					[31, 0.7],
					[38, 0.4],
					[45, 0.18],
				],
				tint: "#ffb050",
				rings: [
					[9, 0.24],
					[18, 0.14],
					[30, 0.08],
				],
				pace: 0.1,
			},
			floor: null,
		},
	}),
};
