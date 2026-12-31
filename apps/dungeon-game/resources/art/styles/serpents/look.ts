/**
 * The Temple of Serpents: walls covered in scales of jade between two bands of ivory, a floor of dark diamonds, columns
 * with a snake climbing each one, and red braziers.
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
import { drawScatter, edgesOf, nameMarks, nameSlabs, SHADES, SHADOWS } from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

/** The scale of a wall at a pixel: rows of round plates, each over the one below, lit at its upper edge. */
function scaleAt(x: number, y: number, salt: number): string {
	let row = Math.floor(y / 8);
	let column = Math.floor((x + (row % 2) * 8) / 16);
	let across = ((x + (row % 2) * 8) % 16) - 7.5;
	let down = y % 8;
	let edge = 7.6 - Math.abs(across) ** 2 * 0.13;
	if (down > edge) return "0";
	if (down > edge - 1.6) return "D";
	let isEdge = x < 8 || x > 23;
	if (!isEdge && grain(column + salt * 7, row, 220) > 0.86) return down < 2 ? "A" : "W";
	return band(
		across * 0.12 + down * 0.3,
		[
			[0.2, "A"],
			[1.5, "B"],
		],
		"C",
	);
}

/** The band of ivory of a wall, where one long snake goes in waves. */
function friezeAt(x: number, y: number): string {
	let middle = 5.5 + Math.sin((x / 16) * Math.PI * 2) * 2.4;
	let off = Math.abs(y - middle);
	if (off < 1.7) return x % 4 === 0 ? "R" : "Q";
	if (off < 2.7) return "0";
	return y < 2 ? "T" : "U";
}

/** The far wall: a frieze, the scales, and a step of ivory at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y === 0 || y === 13 || y === 54 || y === 63) return "0";
		if (y < 13) return friezeAt(x, y - 1);
		if (y < 54) return scaleAt(x, y - 14, salt);
		return band(
			y,
			[
				[56, "T"],
				[60, "U"],
			],
			"V",
		);
	});
}

/** The head of a cobra with its hood open, from the front. */
const COBRA: Grid = [
	"...000000...",
	"..0TTTTTU0..",
	".0TTUUUUVV0.",
	"0TTRUUUURVV0",
	"0TURUUUURUV0",
	"0TUUUUUUUUV0",
	"0TUTUUUUUUV0",
	".0TUTTUUUV0.",
	".0TUTTUUVV0.",
	"..0TUTUVV0..",
	"..0TTTUVV0..",
	"...0TTUV0...",
	"...0TTUV0...",
];

/** A half column that ends in the head of a cobra. */
function drawPost(): Sketch {
	return drawFace()
		.each((x, y) => {
			let isWide = y < 5 || y > 52;
			let half = isWide ? 9 : 5.6;
			let off = x - 15.5;
			if (y < 1 || y > 62 || Math.abs(off) > half + 1) return null;
			if (Math.abs(off) > half || y === 5 || y === 52 || y === 62) return "0";
			if (!isWide && (y - 6) % 9 === 8) return "V";
			return band(
				off / half,
				[
					[-0.4, "T"],
					[0.4, "U"],
				],
				"V",
			);
		})
		.stamp(COBRA, 10, 9);
}

/** A hollow in the wall with an idol: a snake rolled up on itself. */
function drawNiche(): Sketch {
	return drawFace()
		.each((x, y) => {
			let top = 18 + Math.max(0, Math.abs(x - 15.5) - 4) ** 1.6 * 0.5;
			if (x < 3 || x > 28 || y < top || y > 53) return null;
			if (x < 5 || x > 26 || y < top + 2) return x < 16 ? "T" : "V";
			if (x === 5 || x === 26 || y < top + 3) return "0";
			return y > 50 ? "V" : "Z";
		})
		.each((x, y) => {
			for (let [middle, half] of [
				[47.5, 8],
				[42.5, 6],
				[38, 4.2],
			] as const) {
				let far = Math.hypot((x - 15.5) / half, (y - middle) / 2.9);
				if (far > 1.34) continue;
				if (far > 1) return "0";
				if ((x + middle) % 6 < 1.4) return "R";
				return y < middle ? "P" : "Q";
			}
			return null;
		})
		.fill(14, 32, 4, 4, "P")
		.fill(14, 31, 4, 1, "0")
		.fill(13, 32, 1, 4, "0")
		.fill(18, 32, 1, 4, "0")
		.fill(14, 34, 1, 1, "2")
		.fill(17, 34, 1, 1, "2");
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 4) return ["0", "T", "U", "V"][distance]!;
		if (distance === 4) return "0";
		let row = along % 8;
		let edge = 7.4 - Math.abs(distance - 10.5) ** 2 * 0.14;
		if (row > edge) return "0";
		return band(
			row,
			[
				[1.5, "G"],
				[edge - 1.6, "H"],
			],
			"I",
		);
	},
	trim: (distance, along) => {
		if (distance === 0 || distance === 9) return "0";
		if (distance > 9) return null;
		if (distance === 7) return "0";
		if (distance > 7) return along % 8 < 4 ? "Q" : "P";
		return band(
			distance,
			[
				[2, "T"],
				[5, "U"],
			],
			"V",
		);
	},
	dimmed: { T: "U", U: "V", G: "H", H: "I", I: "J", P: "Q", Q: "R" },
	jamb: (across, y) => {
		if (across > 8) return null;
		if (across === 0 || across === 8 || y < 2) return "0";
		if (Math.floor((y + across) / 5) % 3 === 0) return across < 5 ? "P" : "Q";
		return band(
			across,
			[
				[3, "T"],
				[6, "U"],
			],
			"V",
		);
	},
	beyond: "X",
};

/** The floor: slabs cut in diamonds as the back of a snake, with a pale one in the middle of the light ones. */
function drawSlab(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (lit === 0 || shaded === 0) return "d";
			if (lit === 1) return "f";
			let far = Math.abs((x % 16) - 7.5) + Math.abs((y % 16) - 7.5);
			if (far > 7 && far < 8.6) return "c";
			let [column, row] = [x >> 4, y >> 4];
			if (tone === 1 && far < 3.4 && grain(column, row, salt + 230) > 0.4) return "e";
			return far < 7 ? "b" : "a";
		})
		.tile();
}

/** The way through a door: bands of ivory with a zigzag between them. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [across, along] = isTurned ? [x, y] : [y, x];
			let band16 = across % 16;
			if (band16 === 0 || band16 === 15) return "0";
			if (band16 < 3) return "T";
			if (band16 > 12) return "V";
			let zigzag = 5 + Math.abs((along % 10) - 5);
			return Math.abs(band16 - zigzag) < 1.5 ? "U" : "a";
		})
		.tile();
}

/** A brazier held by the wall, with a fire of red coals. */
function drawBraziers(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let brazier: Grid = [
		"....2....",
		"...212...",
		"..32123..",
		".3221223.",
		".3211123.",
		"000000000",
		"0TTTTUUV0",
		".0TTUUV0.",
		"..0TUV0..",
		"...000...",
	];
	let sketch = new Sketch();
	for (let [x, y] of places) sketch.stamp(brazier, x, y);
	return sketch.tile();
}

/** A column with a snake that climbs around it. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 2 || y > 62) return null;
		let isStone = y < 11 || y > 52;
		let half = isStone ? 11 : 7;
		let off = x - 15.5;
		if (!isStone) {
			let turn = (y - 11 + (off + 9) * 0.55) % 15;
			let wide = 8.8;
			if (Math.abs(off) <= wide + 1 && turn < 7) {
				if (Math.abs(off) > wide || turn < 1 || turn >= 6) return "0";
				if (Math.floor((off + 20) / 4) % 2 === 0 && turn > 2 && turn < 5) return "R";
				return turn < 3 ? "P" : "Q";
			}
		}
		if (Math.abs(off) > half + 1) return null;
		if (Math.abs(off) > half || y === 2 || y === 62 || y === 10 || y === 53) return "0";
		return band(
			off / half,
			[
				[-0.4, "T"],
				[0.4, "U"],
			],
			"V",
		);
	});
}

/** The dark past the walls, with the scales of something large barely in sight. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			let key = scaleAt(x, y, 0);
			let far = Math.hypot(x - 8 - index * 6, y - 14);
			return key === "D" && far < 13 ? "Y" : "X";
		})
		.tile();
}

const SKIN_SHED: Grid = [".PP....PP.", "PQQP..PQQP", "P..PQQP..P", "....PP...."];
const EGG: Grid = [".00.", "0TU0", "0TU0", "0UV0", ".00."];
const LEAF: Grid = ["A...", "BA.A", ".BAB", "..B."];

/** Its tiles. */
function drawTiles(): TileSet {
	return {
		...nameSlabs(drawSlab),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[LEAF, 5, 6],
				[LEAF, 10, 10],
			]),
			drawScatter([
				[LEAF, 20, 20],
				[LEAF, 14, 24],
				[LEAF, 24, 15],
			]),
			drawScatter([
				[LEAF, 8, 22],
				[EGG, 20, 20],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([[SKIN_SHED, 9, 12]]),
			drawScatter([
				[EGG, 12, 12],
				[EGG, 17, 15],
				[EGG, 9, 17],
			]),
			drawScatter([[SKIN_SHED, 15, 19]]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawNiche()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(1)),
		"vein-0": drawBraziers([
			[3, 8],
			[18, 14],
		]),
		"vein-1": drawBraziers([[12, 10]]),
		"vein-2": drawBraziers([
			[2, 14],
			[13, 7],
			[22, 15],
		]),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: jade, ivory, a floor of dark wine and the red of its fires. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fff4c0",
	2: "#ff9448",
	3: "#e0403c",
	a: "#4c3440",
	b: "#583c48",
	c: "#3c2834",
	d: "#281c28",
	e: "#7c5458",
	f: "#745060",
	A: "#8ce0a8",
	B: "#44a47c",
	C: "#2c7864",
	D: "#1c5450",
	E: "#183c40",
	G: "#58a880",
	H: "#347060",
	I: "#24504c",
	J: "#183838",
	P: "#ffb070",
	Q: "#d86048",
	R: "#7c2c3c",
	T: "#fff0d0",
	U: "#d4bc98",
	V: "#947c6c",
	W: "#e0c070",
	X: "#140c14",
	Y: "#2c2028",
	Z: "#1c1420",
};

/** Its doors: two leaves of scales with a snake down the edge of each. */
const DOOR: DoorLook = {
	leaf: (x, y) => {
		let from = x < 32 ? 31 - x : x - 32;
		if (from === 0) return "0";
		let middle = 6 + Math.sin(y * 0.3) * 2.6;
		let off = Math.abs(from - middle);
		if (off < 2.4) return y % 6 < 2 ? "k" : "w";
		if (off < 3.4) return "0";
		let row = Math.floor(y / 8);
		let across = ((from + (row % 2) * 6) % 12) - 5.5;
		let edge = 7.6 - across * across * 0.2;
		if (y % 8 > edge) return "0";
		return band(
			y % 8,
			[
				[2, "h"],
				[edge - 2, "m"],
			],
			"d",
		);
	},
	colors: {
		0: "#14111d",
		h: "#8ce0a8",
		m: "#44a47c",
		d: "#1c5450",
		k: "#7c2c3c",
		w: "#ffb070",
	},
};

/** The look of the style. */
export const SERPENTS_LOOK: StyleLook = {
	door: DOOR,
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#122031", strength: 0.95 },
			vein: {
				reach: [
					[22, 1],
					[30, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#ff8048",
				rings: [
					[9, 0.26],
					[18, 0.16],
					[30, 0.08],
				],
				pace: 0.8,
			},
			floor: null,
		},
	}),
};
