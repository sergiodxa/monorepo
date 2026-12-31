/**
 * The Burrow: walls of red clay dug with claws, with roots that hang out of them and the mouths of smaller tunnels, a
 * floor of trodden earth with straw, jars full of fireflies, and the paler earth that gives way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { Skin } from "../../strata/walls";
import type { TileSet } from "../../tiles";
import type { StyleLook } from "../look";

import { band, grain, Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import { drawScatter, drift, nameMarks, nameSlabs, SHADES, SHADOWS } from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";
import { drawPatchTiles } from "../crypt/patches";

/** Clay in soft bulges, each lit on top, with the marks of claws across it. */
function clayAt(x: number, y: number, salt: number): string {
	let wave = Math.round(Math.sin((x / TILE) * Math.PI * 2 + 1) * 3 + drift(x, y % TILE, salt) * 7);
	let bulge = (y + wave + 64) % 17;
	if (bulge === 0) return "0";
	if (bulge < 3) return "A";
	if (bulge > 14) return "E";
	let claw = (x * 2 + y + salt * 9) % 32;
	if (claw < 6 && claw % 3 === 0 && bulge > 4 && bulge < 12 && grain(x >> 4, y >> 4, salt) > 0.4)
		return "D";
	return bulge > 10 ? "D" : band(drift(x, (y + 7) % TILE, salt + 3), [[0.36, "B"]], "C");
}

/** Roots that hang from the top, thick where they come out and gone before the middle. */
function rootAt(x: number, y: number, salt: number): string | null {
	for (let root = 0; root < 3; root++) {
		let long = 14 + grain(root, salt, 20) * 22;
		if (y > long) continue;
		let middle = 5 + root * 10 + Math.sin(y / 5 + root * 2 + salt) * 2.4;
		let half = 2.2 * (1 - y / long) + 0.6;
		let across = x - middle;
		if (Math.abs(across) > half + 1) continue;
		if (Math.abs(across) > half) return "0";
		return across < 0 ? "T" : "U";
	}
	return null;
}

/** The far wall: turf at the top, clay with its roots, and loose earth at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y === 0 || y === 63) return "0";
			let heap = 63 - y - Math.round(2 + Math.sin((x / TILE) * Math.PI * 4) * 2);
			if (heap < 0) return y > 61 ? "D" : "B";
			if (heap === 0) return "0";
			let isEdge = x < 3 || x > 28;
			return clayAt(x, y, isEdge ? 0 : salt);
		})
		.each((x, y) => (y > 0 ? rootAt(x, y, salt) : null));
}

/** The mouth of a small tunnel, with two eyes that look out of it. */
function drawHole(hasEyes: boolean): Sketch {
	let sketch = drawFace(2).each((x, y) => {
		let far = Math.hypot((x - 15.5) / 11, (y - 48) / 13);
		if (far > 1.24 || y > 58) return null;
		if (far > 1.12) return "0";
		if (far > 1) return y < 46 ? "A" : "B";
		return far > 0.9 ? "0" : "Z";
	});
	if (!hasEyes) return sketch;
	return sketch.stamp(["yy...yy", "y0...y0"], 12, 46);
}

/** A trunk that holds the roof, tied with rope. */
function drawPost(): Sketch {
	return drawFace().each((x, y) => {
		let half = 6 + (y < 10 ? (10 - y) * 0.5 : 0) + (y > 54 ? (y - 54) * 0.5 : 0);
		let across = x - 15.5;
		if (Math.abs(across) > half + 1) return null;
		if (Math.abs(across) > half) return "0";
		if (y > 24 && y < 32) return y === 25 || y === 31 ? "0" : ["T", "y"][(x + y) % 2]!;
		return across < -half * 0.4 ? "T" : band(across, [[half * 0.4, "U"]], "V");
	});
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		let row = (along + Math.round(Math.sin(distance / 3) * 2) + 32) % 16;
		if (row === 0) return "0";
		if (distance < 3 || row === 1) return "G";
		if (distance > 13 || row > 12) return "J";
		return row > 8 ? "I" : "H";
	},
	trim: (distance, along) => {
		if (distance === 0 || distance === 8) return "0";
		if (distance > 8) return null;
		let tuft = grain(along >> 1, 0, 24) > 0.5 ? 4 : 3;
		if (distance < tuft) return distance === 1 ? "G" : "H";
		return distance > 5 ? "J" : "I";
	},
	dimmed: { G: "H", H: "I", I: "J", T: "U", U: "V" },
	jamb: (across, y) => {
		if (across > 8) return null;
		if (across === 0 || across === 8 || y < 2) return "0";
		if (across < 3) return "T";
		return across > 5 ? "V" : "U";
	},
	beyond: "X",
};

/** The floor: earth trodden smooth in broad patches, with a stone here and there. */
function drawEarth(_sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let damp = drift(x, y, salt);
			if (damp > 0.62) return "b";
			if (damp < 0.32) return "c";
			return "a";
		})
		.each((x, y) => {
			if (tone === 0) return null;
			let [cx, cy] = [8 + grain(1, salt, 25) * 16, 8 + grain(2, salt, 25) * 16];
			let far = Math.hypot((x - cx) / 4, (y - cy) / 2.8);
			if (far > 1) return null;
			if (far > 0.75) return "d";
			return y < cy ? "f" : "e";
		})
		.tile();
}

/** The way through a door: earth beaten flat between two roots. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 16;
			if (across < 3) return ["f", "e", "d"][across]!;
			return drift(x, y, 5) > 0.6 ? "b" : "a";
		})
		.tile();
}

/** A jar with fireflies on a peg of the wall. */
const JAR: Grid = [
	"..000..",
	".0TTT0.",
	"..000..",
	".03330.",
	"0321230",
	"0211120",
	"0321230",
	"0233320",
	".00000.",
];

/** Jars on the wall, by the corner of each. */
function drawJars(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let sketch = new Sketch();
	for (let [x, y] of places) sketch.stamp(["..U..", "..U.."], x + 1, y - 2).stamp(JAR, x, y);
	return sketch.tile();
}

/** A stump of a great root that comes up through the floor and into the roof. */
function drawRoot(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let half =
				7 + Math.sin(y / 6) * 1 + (y < 14 ? (14 - y) * 0.35 : 0) + (y > 46 ? (y - 46) * 0.45 : 0);
			let across = x - 15.5 - Math.sin(y / 9) * 1.6;
			if (y > 62 || Math.abs(across) > half) return null;
			if (Math.abs(across) > half - 1 || y === 62) return "0";
			let twist = (x + y * 0.5 + 40) % 7;
			if (twist < 1) return "V";
			return across < -half * 0.35 ? "T" : band(across, [[half * 0.4, "U"]], "V");
		})
		.stamp([".00.", "0ZZ0", "0ZZ0", ".00."], 15, 26);
}

/** The dark past the walls, with the lines of far tunnels. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			let far = Math.hypot(((x + index * 9) % 32) - 16, ((y + index * 13) % 32) - 16);
			return far < 6 && far > 4 && y % 32 < 16 + index * 3 ? "Y" : "X";
		})
		.tile();
}

/** How many clods of the loose earth a tile has across, so they go on from one tile to the next. */
const CLODS = 4;

/** The two clods nearest to a point of the loose earth: how far it is from each, and where the nearest one is. */
function clodAt(
	x: number,
	y: number,
): { near: number; next: number; from: [number, number]; id: number } {
	let size = 32 / CLODS;
	let [column, row] = [Math.floor(x / size), Math.floor(y / size)];
	let found = { near: Infinity, next: Infinity, from: [0, 0] as [number, number], id: 0 };
	for (let across of [column - 1, column, column + 1]) {
		for (let down of [row - 1, row, row + 1]) {
			let [one, other] = [(across + CLODS) % CLODS, (down + CLODS) % CLODS];
			let away: [number, number] = [
				x - (across + 0.15 + grain(one, other, 41) * 0.7) * size,
				y - (down + 0.15 + grain(one, other, 42) * 0.7) * size,
			];
			let far = Math.hypot(away[0], away[1] * 1.15);
			if (far < found.near) {
				found = { near: far, next: found.near, from: away, id: one * CLODS + other };
			} else if (far < found.next) found.next = far;
		}
	}
	return found;
}

/** The earth that gives way: loose clods of any shape, each lit from above, with dark gaps between them. */
function softAt(x: number, y: number, depth: number): string {
	if (depth < 1.5) return "c";
	let { from, id, near, next } = clodAt(x, y);
	if (next - near < 1.3) return "c";
	if (from[1] < -1 && next - near < 3) return "i";
	return id % 3 === 0 ? "i" : "V";
}

/** Cracks over the earth that somebody stands on, few or many. */
function drawCracks(isLate: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [across, down] = [x - 15.5, y - 15.5];
			let far = Math.hypot(across, down);
			let arm = Math.atan2(down, across) + Math.sin(far / 2.5) * 0.24;
			let turn = Math.abs((((arm / (Math.PI * 2)) * (isLate ? 7 : 4) + 9) % 1) - 0.5);
			if (far > (isLate ? 15 : 10) || turn > (isLate ? 1.5 : 1) / (far + 2)) return null;
			return "0";
		})
		.tile();
}

/** What is left where it gave way: a hole not deep enough to fall through. */
function drawPit(): Grid {
	return new Sketch()
		.each((x, y) => {
			let ragged = grain(x >> 2, y >> 2, 28) * 0.12;
			let far = Math.hypot((x - 15.5) / 15.4, (y - 15.5) / 14.4) + ragged;
			if (far > 1) return null;
			if (far > 0.88) return y < 16 ? "0" : "g";
			if (y < 13 - Math.abs(x - 15.5) * 0.2) return "Z";
			return drift(x, y, 29) > 0.55 ? "d" : "c";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let straw: Grid = ["y......", ".yyy...", "....yyT", "..yy...", "yy....."];
	let bone: Grid = ["ww...", ".www.", "...ww"];
	let clod: Grid = [".gg.", "giih", ".hh."];
	return {
		...nameSlabs(drawEarth),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[straw, 5, 6],
				[straw, 14, 15],
			]),
			drawScatter([
				[straw, 18, 19],
				[clod, 8, 22],
			]),
			drawScatter([
				[straw, 20, 8],
				[bone, 9, 18],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[clod, 7, 9],
				[bone, 21, 17],
			]),
			drawScatter([
				[clod, 19, 21],
				[clod, 8, 14],
			]),
			drawScatter([
				[bone, 11, 10],
				[clod, 16, 24],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawHole(false)),
		...halves("post", drawPost()),
		...halves("niche", drawHole(true)),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawJars([
			[3, 8],
			[13, 13],
			[23, 7],
		]),
		"vein-1": drawJars([
			[6, 12],
			[18, 8],
		]),
		"vein-2": drawJars([[12, 9]]),
		...halves("pillar", drawRoot()),
		...drawPatchTiles("soft", softAt),
		"soft-crack-0": drawCracks(false),
		"soft-crack-1": drawCracks(true),
		"soft-pit": drawPit(),
	};
}

/** Its colors: red clay, pale roots and the green light of the fireflies. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fbffd0",
	2: "#c8f060",
	3: "#5c8c44",
	a: "#5c3c3c",
	b: "#6c4844",
	c: "#4c3036",
	d: "#30202c",
	e: "#8c7470",
	f: "#b09890",
	g: "#c89870",
	h: "#6c4440",
	i: "#a07058",
	A: "#dc8c64",
	B: "#b86850",
	C: "#a05848",
	D: "#7c4040",
	E: "#583038",
	G: "#a86450",
	H: "#7c4844",
	I: "#643a3c",
	J: "#442834",
	T: "#ecc890",
	U: "#b88c60",
	V: "#7c5848",
	X: "#140c14",
	Y: "#2c1c24",
	Z: "#1c1018",
	w: "#f0e8d0",
	y: "#f0cc60",
};

/** The look of the style. */
export const BURROW_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#1f1432", strength: 0.95 },
			vein: {
				reach: [
					[22, 1],
					[30, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#b8f060",
				rings: [
					[9, 0.26],
					[18, 0.16],
					[30, 0.08],
				],
				pace: 0.7,
			},
			floor: null,
		},
	}),
};
