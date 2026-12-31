/**
 * The Cursed Castle: halls papered in wine red over dark panels with a gold rail, a floor of black and gray checks worn by
 * dances nobody remembers, torn banners, and candles that somebody still lights.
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
} from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

/** A figure of the paper on the walls, half a tile wide. */
const FIGURE: Grid = [
	".......bb.......",
	"......baab......",
	"...b..baab..b...",
	"..bab.baab.bab..",
	"..baabbaabbaab..",
	"...baaaaaaaab...",
	"....bbaaaabb....",
	"..bb..baab..bb..",
	".baab.baab.baab.",
	".bab..baab..bab.",
	"..b....bb....b..",
	".......bb.......",
];

/** The keys the figure of the paper is painted with. */
const PRINTED: Readonly<Record<string, string>> = { a: "B", b: "C" };

/** The paper of the wall, whose figures go on from one tile to the next and are half gone where it is damp. */
function paperAt(x: number, y: number, salt: number): string {
	let row = Math.floor(y / 15);
	let key = FIGURE[y % 15]?.[(x + (row % 2) * 8) % 16];
	if (salt > 0 && drift(x, y, salt + 70) > 0.8) return "E";
	return key === undefined || key === "." ? "D" : PRINTED[key]!;
}

/** The dark panels under the rail: a frame with a lit edge around a sunken board. */
function panelAt(x: number, y: number): string {
	let along = x % 16;
	if (along === 0 || along === 15) return "0";
	if (y === 0 || y === 14) return "0";
	if (along < 3 || along > 12 || y < 3 || y > 11) return along < 3 || y < 3 ? "G" : "I";
	if (along === 3 || y === 3) return "0";
	return along === 12 || y === 11 ? "G" : "H";
}

/** The far wall: a gold molding, the paper, the rail and the panels. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y === 0 || y === 7 || y === 63 || y === 41 || y === 47) return "0";
		if (y < 7) {
			if (y === 1) return "T";
			if (y > 4) return "V";
			return (x + 2) % 8 < 4 ? "T" : "U";
		}
		if (y < 41) return paperAt(x, y - 8, x < 4 || x > 27 ? 0 : salt);
		if (y < 47) return y === 42 ? "T" : band(y, [[45, "U"]], "V");
		return panelAt(x, y - 48);
	});
}

/** A banner of the house, which nobody remembers, torn at its foot. */
function drawBanner(): Sketch {
	return drawFace()
		.fill(5, 9, 22, 1, "0")
		.fill(5, 10, 22, 2, "T")
		.fill(5, 12, 22, 1, "0")
		.each((x, y) => {
			let end = 44 + Math.round(Math.sin(x * 1.1) * 3 + (x > 18 ? 4 : 0));
			if (x < 7 || x > 24 || y < 13 || y > end) return null;
			if (x === 7 || x === 24 || y === end) return "0";
			if (x === 8 || x === 23) return "U";
			let [across, down] = [Math.abs(x - 15.5), y - 26];
			let isMoon = Math.hypot(x - 15.5, down) < 6 && Math.hypot(x - 18.5, down + 1) > 5;
			if (isMoon) return "T";
			return across > 5 && (x + (y >> 3)) % 7 === 0 ? "Q" : "P";
		});
}

/** A tall window with a pale night behind it. */
function drawWindow(): Sketch {
	return drawFace().each((x, y) => {
		let top = 12 + Math.max(0, Math.abs(x - 15.5) - 2) * 1.1;
		if (x < 6 || x > 25 || y < top || y > 40) return null;
		if (x < 7 || x > 24 || y < top + 1 || y === 40) return "0";
		if (x < 9 || x > 22 || y < top + 3 || y > 37) return x < 9 || y < top + 3 ? "T" : "V";
		if (x === 15 || x === 16 || y === 27) return "0";
		let isMoon = Math.hypot(x - 19, y - 21) < 2.6;
		return isMoon ? "f" : band(y, [[30, "M"]], "N");
	});
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 4) return ["0", "T", "U", "V"][distance]!;
		if (distance === 4) return "0";
		if (distance < 12) return along % 16 < 2 ? "C" : "D";
		if (distance === 12) return "U";
		return along % 16 === 0 ? "0" : "H";
	},
	trim: (distance, along) => {
		if (distance === 0 || distance === 8) return "0";
		if (distance > 8) return null;
		if (distance < 3) return distance === 1 ? "T" : "U";
		if (along % 16 === 15) return "0";
		return distance > 6 ? "I" : "H";
	},
	dimmed: { T: "U", U: "V", C: "D", D: "E", G: "H", H: "I" },
	jamb: (across, y) => {
		if (across > 8) return null;
		if (across === 0 || across === 8 || y < 2) return "0";
		if (across < 3) return "T";
		return across > 5 ? "V" : "U";
	},
	beyond: "X",
};

/** The floor: checks of black and gray marble, each with its lit edge, worn where people walk. */
function drawChecks(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let isPale = ((x >> 4) + (y >> 4)) % 2 === 0;
			let [along, down] = [x % 16, y % 16];
			let { lit, shaded } = edgesOf(sides, x, y);
			if (lit === 0 || shaded === 0 || along === 15 || down === 15) return "d";
			if (along === 0 || down === 0) return isPale ? "f" : "e";
			let worn = drift(x, y, salt + tone);
			if (worn > 0.72) return isPale ? "e" : "b";
			return isPale ? "b" : "a";
		})
		.tile();
}

/** The way through a door: a strip of red carpet with a gold edge. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = isTurned ? y : x;
			if (across < 4 || across > 27) return "a";
			if (across === 4 || across === 27) return "0";
			if (across === 5 || across === 26) return "U";
			return (isTurned ? x : y) % 8 === 7 ? "Q" : "P";
		})
		.tile();
}

/** A candle and its flame. */
const CANDLE: Grid = [".1.", "121", "121", "232", ".3.", "www", "wwS", "wwS"];

/** Brackets of gold on the wall with a candle on each. */
function drawBrackets(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let sketch = new Sketch();
	for (let [x, y] of places)
		sketch.stamp(["0UTTU0", ".0UU0.", "..00.."], x - 1, y + 8).stamp(CANDLE, x, y);
	return sketch.tile();
}

/** A column of dark marble between two rings of gold. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let isRing = y < 11 || y > 51;
		let half = isRing ? 11 : 8;
		let across = x - 15.5;
		if (y < 2 || y > 62 || Math.abs(across) > half + 1) return null;
		if (Math.abs(across) > half || y === 2 || y === 62 || y === 10 || y === 52) return "0";
		if (isRing) return across < -4 ? "T" : band(across, [[4, "U"]], "V");
		let vein = grain((x + (y >> 1)) >> 1, y >> 3, 81) > 0.86;
		if (vein) return "f";
		return across < -4 ? "e" : band(across, [[3, "b"]], "a");
	});
}

/** The dark past the walls. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => (index > 0 && (x + index * 5) % 16 === 0 && (y >> 3) % 2 === 0 ? "Y" : "X"))
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let wax: Grid = [".ww.", "wSSw", ".SS."];
	let rag: Grid = ["PP..", "PQPP", ".PQ."];
	let chip: Grid = ["ff", "fe", ".d"];
	return {
		...nameSlabs(drawChecks),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[rag, 5, 6],
				[chip, 12, 10],
			]),
			drawScatter([[wax, 18, 19]]),
			drawScatter([
				[rag, 22, 25],
				[wax, 9, 22],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([[chip, 7, 9]]),
			drawScatter([
				[chip, 19, 21],
				[wax, 8, 14],
			]),
			drawScatter([[rag, 11, 10]]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawBanner()),
		...halves("niche", drawWindow()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawBrackets([
			[5, 8],
			[23, 8],
		]),
		"vein-1": drawBrackets([
			[8, 6],
			[20, 11],
		]),
		"vein-2": drawBrackets([[14, 8]]),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: wine and old gold over dark wood, and marble the color of ash. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fffbd8",
	2: "#ffc04c",
	3: "#e8703c",
	a: "#2c2830",
	b: "#46404a",
	c: "#221e28",
	d: "#1a161e",
	e: "#38323c",
	f: "#625a64",
	A: "#c46470",
	B: "#a43c50",
	C: "#8a2c44",
	D: "#702038",
	E: "#54182c",
	G: "#7c5444",
	H: "#583830",
	I: "#3c2628",
	M: "#5c80b8",
	N: "#8cb4dc",
	P: "#b42840",
	Q: "#7c1834",
	S: "#d0b890",
	T: "#f0c868",
	U: "#b88440",
	V: "#744c30",
	X: "#0e080c",
	Y: "#20121a",
	Z: "#301420",
	w: "#fff4dc",
};

/** The double doors: dark boards with a gold frame and a ring on each leaf. */
const DOOR: DoorLook = {
	leaf: (x, y) => {
		let along = x % 32;
		if (x === 31 || x === 32 || along === 0) return "0";
		if (y < 4 || y > 59) return y === 3 || y === 60 ? "0" : "i";
		if (along < 4 || along > 27) return along < 2 || along === 28 ? "h" : "m";
		let isFrame = y < 8 || y > 55 || Math.abs(y - 31.5) < 3;
		if (isFrame) return y % 4 === 0 ? "k" : "i";
		let isRing = Math.abs(Math.hypot(x - (x < 32 ? 24 : 39), y - 40) - 3) < 1;
		if (isRing) return "w";
		return along % 8 === 3 ? "d" : "m";
	},
	colors: {
		0: "#160c10",
		h: "#8c5c48",
		m: "#5c3830",
		d: "#3c2428",
		i: "#e0b058",
		k: "#a06c38",
		w: "#fff0b0",
	},
};

/** The look of the style. */
export const CASTLE_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#19163b", strength: 0.93 },
			vein: {
				reach: [
					[24, 1],
					[33, 0.7],
					[42, 0.4],
					[52, 0.18],
				],
				tint: "#ffac5c",
				rings: [
					[9, 0.26],
					[19, 0.16],
					[32, 0.08],
				],
				pace: 0.9,
			},
			floor: null,
		},
	}),
	door: DOOR,
};
