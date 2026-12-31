/**
 * The Harpies' Nest: walls woven out of thick sticks, a floor of trodden straw, the open sky past them, and clutches of
 * pale eggs that shine blue. The wind has combed the straw along the lanes it blows through.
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
	edgesOf,
	nameMarks,
	nameSlabs,
	SHADES,
	SHADOWS,
	swell,
} from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

/** A feather caught between the sticks. */
const FEATHER: Grid = [
	".....00.",
	"...00W0.",
	"..0WWw0.",
	".0WWwv0.",
	".0Wwv0..",
	"0Wwv0...",
	"0wv0....",
	"0v0.....",
	"00......",
];

/** A small feather on the floor. */
const DOWN: Grid = ["...WW", ".WWwv", "Wwvv.", "v...."];

/** Loose straw. */
const STRAW: Grid = ["f......", ".ff....", "...ff..", ".....ff"];

/** An egg, lit from the upper left. */
const EGG: Grid = [
	"..0000..",
	".011120.",
	"01111220",
	"01122320",
	"01122220",
	"01232220",
	"02222230",
	"02222330",
	".023330.",
	"..0000..",
];

/** The length and the thickness of each stick of the wall, in pixels. */
const STICK = { long: 16, thick: 8 } as const;

/**
 * The weave of the walls: each stick goes over one upright and under the next, so its ends sink into the dark. The keys
 * go from its lit edge to its shaded one.
 */
function weaveAt(x: number, y: number, keys = "TABC"): string {
	let bent = y + 4 + Math.round(Math.sin((x / TILE) * Math.PI * 2) * 2);
	let row = Math.floor(bent / STICK.thick);
	let down = bent % STICK.thick;
	let along = (x + (row % 2) * STICK.long) % (STICK.long * 2);
	if (down === STICK.thick - 1) return "0";
	if (along >= STICK.long + 2 && along < STICK.long * 2 - 2) {
		let across = along - STICK.long - 2;
		if (across === 0 || across === 11) return "0";
		return band(across, [[4, "G"]], across > 8 ? "I" : "H");
	}
	let [light, body, shade, dark] = keys as unknown as [string, string, string, string];
	let isEnd = along === STICK.long + 1 || along === STICK.long * 2 - 2;
	if (isEnd) return "0";
	if (down === 0) return light;
	let isKnot = grain(x >> 2, row, 80) > 0.9;
	if (isKnot && down > 2 && down < 5) return dark;
	return down < 4 ? body : shade;
}

/** The far wall: the weave, with straw that falls out of it over the floor. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y === 0 || y === 63) return "0";
		let tuft = 53 + Math.round(grain(x >> 1, salt, 81) * 6);
		if (y > tuft) {
			if (y === tuft + 1) return "0";
			return band(grain(x >> 1, y >> 2, 82 + salt), [[0.34, "r"]], x % 3 === 0 ? "f" : "u");
		}
		return weaveAt(x, y);
	});
}

/** A trunk that holds the nest, bound with rope. */
function drawPost(): Sketch {
	return drawFace().each((x, y) => {
		let across = x - 15.5;
		let half = 10 + (y > 50 ? (y - 50) * 0.3 : 0);
		if (Math.abs(across) > half + 1 || y < 1 || y > 62) return null;
		if (Math.abs(across) > half) return "0";
		let isRope = (y > 17 && y < 26) || (y > 41 && y < 47);
		if (isRope) {
			if (y === 18 || y === 25 || y === 42 || y === 46) return "0";
			return (x + y) % 5 === 0 ? "r" : band(across, [[4, "f"]], "u");
		}
		return band(
			across,
			[
				[-6, "G"],
				[2, "H"],
			],
			"I",
		);
	});
}

/** A hollow in the weave where somebody keeps their eggs. */
function drawHollow(): Sketch {
	return drawFace()
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 11.5, (y - 34) / 13);
			if (far > 1) return null;
			return far > 0.88 ? "0" : "Z";
		})
		.stamp(EGG, 6, 32)
		.stamp(EGG, 17, 32)
		.stamp(EGG, 12, 28)
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 11, (y - 34) / 13);
			if (far > 1 || y < 39 + grain(x >> 1, 0, 83) * 3) return null;
			return x % 3 === 0 ? "f" : "u";
		});
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		let bent = (along + Math.round(Math.sin(distance / 3)) + TILE) % 8;
		if (bent === 7) return "0";
		if (bent === 0) return "G";
		return bent < 4 ? "H" : "I";
	},
	trim: (distance, along) => {
		let edge = 7 + Math.round(grain(along >> 2, 0, 84) * 3);
		if (distance <= 0) return "0";
		if (distance > edge) return null;
		if (distance === edge) return "0";
		if (distance === 4) return "C";
		return distance < 4 ? band(distance, [[2, "T"]], "A") : "B";
	},
	dimmed: { G: "H", H: "I", I: "J" },
	jamb: (across, y) => {
		let edge = 9 + Math.round(Math.sin(y / 5));
		if (across > edge || y < 2) return null;
		if (across === 0 || across === edge || y === 63) return "0";
		if (y > 26 && y < 33) return y === 27 || y === 32 ? "0" : "f";
		if (across < 3) return "G";
		return across > 6 ? "I" : "H";
	},
	beyond: "X",
};

/** The floor: straw trodden flat, in beds that lie across each other. */
function drawBed(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (Math.min(lit, shaded) < 1) return "d";
			let [along, across] = tone === 1 ? [x, y] : [y, x];
			let strand = grain(across >> 1, (along + (across >> 1) * 5) >> 3, salt + 85);
			if (strand > 0.9) return "e";
			if (strand < 0.16) return "c";
			return drift(x, y, salt) > 0.56 ? "b" : "a";
		})
		.tile();
}

/** The way through a door: sticks laid side by side. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 8;
			if (across === 7) return "d";
			if (across === 0) return "f";
			return across > 4 ? "c" : "e";
		})
		.tile();
}

/** Eggs in a bed of straw at the foot of the wall, by where each one is. */
function drawClutch(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let sketch = new Sketch();
	for (let [x, y] of places) sketch.stamp(EGG, x, y);
	return sketch
		.each((x, y) => {
			let isUnder = places.some(([left]) => x >= left - 2 && x <= left + 9);
			if (!isUnder || y < 26 + grain(x >> 1, 1, 86) * 3) return null;
			return x % 3 === 0 ? "f" : "u";
		})
		.tile();
}

/** A trunk with a nest on it. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2)
		.stamp(EGG, 8, 1)
		.stamp(EGG, 17, 2)
		.each((x, y) => {
			let across = x - 15.5;
			if (y >= 9 && y < 25) {
				let half = 14 - Math.max(0, y - 15) * 0.7;
				if (Math.abs(across) > half) return null;
				if (Math.abs(across) > half - 1 || y === 9 || y === 24) return "0";
				return weaveAt(x + 3, y + 7);
			}
			if (y < 25 || y > 62) return null;
			let half = 7 + Math.max(0, y - 52) * 0.4;
			if (Math.abs(across) > half + 1) return null;
			if (Math.abs(across) > half || y === 62) return "0";
			return band(
				across,
				[
					[-3, "G"],
					[3, "H"],
				],
				"I",
			);
		});
}

/** The night sky past the walls, with clouds that go by. */
function drawSky(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			return swell(x + index * 32, y * 2, 3) > 0.62 ? "Y" : "X";
		})
		.tile();
}

/** Straw combed by the wind toward the right, with the lines it leaves. */
function drawCombed(): Sketch {
	return new Sketch().each((x, y) => {
		let row = Math.floor(y / 5);
		let start = Math.floor(grain(row, 0, 87) * TILE);
		let along = (x - start + TILE) % TILE;
		if (y % 5 !== 2 || along > 17) return null;
		return along > 13 ? "W" : band(along, [[5, "e"]], "f");
	});
}

/** The lines of a lane by where its wind goes. */
function nameCombed(): TileSet {
	let right = drawCombed().grid();
	let turned = right.map((_, y) => right.map((row) => row[y]).join(""));
	return {
		"gust-right": right,
		"gust-left": flip(right),
		"gust-down": turned,
		"gust-up": [...turned].reverse(),
	};
}

/** Its tiles. */
function drawTiles(): TileSet {
	return {
		...nameSlabs(drawBed),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[STRAW, 5, 6],
				[STRAW, 9, 11],
			]),
			drawScatter([
				[STRAW, 18, 19],
				[DOWN, 14, 24],
			]),
			drawScatter([
				[STRAW, 21, 24],
				[STRAW, 16, 21],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[DOWN, 7, 9],
				[STRAW, 20, 17],
			]),
			drawScatter([[DOWN, 19, 21]]),
			drawScatter([
				[STRAW, 11, 10],
				[DOWN, 16, 23],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1).stamp(FEATHER, 20, 15)),
		...halves("face-2", drawFace(2).stamp(FEATHER, 4, 31)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawHollow()),
		"cap-0": drawSky(0),
		"cap-1": drawSky(1),
		"cap-2": drawSky(2),
		"cap-3": flip(drawSky(2)),
		"vein-0": drawClutch([
			[2, 19],
			[21, 19],
			[11, 17],
		]),
		"vein-1": drawClutch([
			[6, 18],
			[15, 19],
		]),
		"vein-2": drawClutch([[11, 18]]),
		...halves("pillar", drawPillar()),
		...nameCombed(),
	};
}

/** Its colors: golden straw and pale sticks under a blue night. */
const PALETTE: Palette = {
	...SHADES,
	1: "#f4ffff",
	2: "#a8dcf8",
	3: "#6498d0",
	a: "#645840",
	b: "#6e6046",
	c: "#564a38",
	d: "#3e3529",
	e: "#7e6c4a",
	f: "#c8a860",
	A: "#c49c70",
	B: "#98744f",
	C: "#6c4e3c",
	D: "#4e3a34",
	E: "#362a2c",
	G: "#b08c68",
	H: "#846650",
	I: "#5e483e",
	J: "#382c2c",
	T: "#ecd0a0",
	r: "#8c6c40",
	u: "#e0c078",
	W: "#ffffff",
	w: "#c8dcf4",
	v: "#7c9ccc",
	X: "#152444",
	Y: "#20365c",
	Z: "#171620",
};

/** A curtain of long feathers in rows, hung from a stick. */
const DOOR: DoorLook = {
	leaf: (x, y) => {
		let from = x < 32 ? 31 - x : x - 32;
		if (from === 0) return "0";
		if (y < 7) return y === 6 ? "0" : band(y, [[2, "t"]], "k");
		let row = Math.floor((y - 7) / 13);
		let along = (from + (row % 2) * 5) % 10;
		let down = (y - 7) % 13;
		let tip = 9 + Math.sqrt(Math.max(0, 1 - ((along - 4.5) / 5) ** 2)) * 4;
		if (along === 9 || down > tip) return "0";
		if (along === 4) return "d";
		return down < 4 ? "d" : band(along, [[4, "h"]], "m");
	},
	colors: {
		0: "#14111d",
		h: "#f0f8ff",
		m: "#b0ccec",
		d: "#6c8cc0",
		t: "#ecd0a0",
		k: "#98744f",
	},
};

/** The look of the style. */
export const AERIE_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#0e1f2e", strength: 0.92 },
			vein: {
				reach: [
					[26, 1],
					[34, 0.7],
					[42, 0.4],
					[50, 0.18],
				],
				tint: "#8cd0ff",
				rings: [
					[9, 0.24],
					[19, 0.14],
					[32, 0.08],
				],
				pace: 0.12,
			},
			floor: null,
		},
	}),
	door: DOOR,
};
