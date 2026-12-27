/**
 * The Sunken Temple: walls of glazed blue brick with beasts in relief, warm mosaics on the floor, lamps of green
 * glass that still burn, and the floodgate with the basin its water fills.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { SlabShape } from "../../strata/texture";
import type { Skin } from "../../strata/walls";
import type { TileSet } from "../../tiles";
import type { StyleLook } from "../look";

import { band, grain, Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import { joinKits } from "../../strata/kit";
import { drawTerrain } from "../../strata/terrain";
import { drawScatter, edgesOf, nameMarks, nameSlabs, SHADES, SHADOWS } from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { DUNGEON_TILES } from "../../tiles";

/** A glazed brick: twice as long as it is tall, each a shade of its own, with light along its top. */
function brickAt(x: number, y: number, salt: number): string {
	let course = Math.floor(y / 6);
	let across = (x + (course % 2) * 8) % TILE;
	let [down, along] = [y % 6, across % 16];
	if (down === 5 || along === 15) return "E";
	let shade = grain((across >> 4) + (course % 2) * 3, course, along < 0 ? 0 : salt + 60);
	if (down === 0) return shade > 0.4 ? "A" : "B";
	return band(
		shade,
		[
			[0.22, "D"],
			[0.8, "C"],
		],
		"B",
	);
}

/** A row of flowers of eight petals between two lines of gold. */
function friezeAt(x: number, y: number): string {
	if (y === 0 || y === 11) return "T";
	if (y === 1 || y === 10) return "V";
	let [across, down] = [(x % 16) - 7.5, y - 5.5];
	let far = Math.hypot(across, down);
	if (far < 1.3) return "T";
	if (far < 4.4) return Math.abs(Math.sin(Math.atan2(down, across) * 4)) > 0.5 ? "W" : "E";
	return far > 7.4 ? "U" : "E";
}

/** The far wall: a frieze, glazed bricks, and a dark band with a line of gold at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 3 || y === 63) return "0";
		if (y < 15) return friezeAt(x, y - 3);
		if (y === 15 || y === 54) return "0";
		if (y > 54) return y === 55 ? "T" : band(y, [[57, "V"]], x % 8 === 7 ? "0" : "E");
		let isEdge = x < 1 || x > 30;
		return brickAt(x, y - 16, isEdge ? 0 : salt);
	});
}

/** A lion that walks along the wall, raised over the bricks in gold and cream. */
const LION: Grid = [
	"..................WWWW..",
	".................UWWWWW.",
	"T...............UUUWW0WW",
	"TT..............UUUUWWWW",
	".T......TTTTTTTUUUUUWWVV",
	".TT...TTTTTTTTTUUUUUUVV.",
	"..TTTTTTTTTTTTTTUUUUU...",
	"...TTTTTTTTTTTTTUUUU....",
	"...TTTTTTTTTTTTTTUU.....",
	"...TTTVVVVVVTTTTTT......",
	"...TTV......VTTVTT......",
	"..TTV........TT.VTT.....",
	"..TV.........TV..VT.....",
	".TT..........TT...TT....",
	".VVV.........VVV..VVV...",
];

/** A pilaster of red and gold, wider at its head, as the columns of an old palace. */
function drawPost(): Sketch {
	return drawFace()
		.each((x, y) => {
			if (y < 14 || y > 55) return null;
			let half = 10.5 - ((y - 14) / 41) * 2.6;
			let off = Math.abs(x - 15.5);
			if (off > half) return null;
			if (off > half - 1) return "0";
			return band(
				(x - 15.5) / half,
				[
					[-0.62, "p"],
					[0.24, "q"],
				],
				"r",
			);
		})
		.fill(2, 4, 28, 10, "0")
		.fill(3, 5, 26, 3, "T")
		.fill(3, 8, 26, 2, "U")
		.fill(5, 11, 22, 2, "W")
		.fill(6, 19, 19, 1, "T")
		.fill(4, 54, 24, 9, "0")
		.fill(5, 55, 22, 3, "T")
		.fill(5, 58, 22, 4, "U")
		.fill(20, 58, 7, 4, "V");
}

/** A niche with the statue of a cat that sits and watches. */
function drawNiche(): Sketch {
	return drawFace()
		.each((x, y) => {
			if (y < 20 || y > 53) return null;
			let isFrame = x < 5 || x > 26 || y < 23;
			if (x < 3 || x > 28) return null;
			if (x === 3 || x === 28 || y === 20) return "0";
			if (isFrame) return y === 21 || x === 4 ? "T" : "V";
			if (y > 49) return y === 50 ? "T" : "U";
			return "Z";
		})
		.stamp(
			[
				".0....0.....",
				"0W0..0W0....",
				"0WW00WW0....",
				"0WWWWWU0....",
				"0y0WW0y0....",
				"0WWWWUU0....",
				".0WWUU0.....",
				".0TTTT0.....",
				".0WWWU00....",
				"0WWWWWUU0...",
				"0WWWWWUU0...",
				"0WUWWUUU0...",
				"0WUWWUUU00..",
				"0WUWWUUU0U0.",
				"0WUWWUUU0U0.",
				"0WUWWUUUUU0.",
				"000000000000",
			],
			10,
			33,
		);
}

/** What the walls are made of. Seen from the side, their bricks run along the wall under a rim of gold. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 3) return distance === 1 ? "T" : "V";
		if ((distance - 3) % 5 === 4) return "J";
		let course = Math.floor((distance - 3) / 5);
		let place = (along + (course % 2) * 8) % 16;
		if (place === 15) return "J";
		return band(
			course,
			[
				[0, "G"],
				[2, "H"],
			],
			"I",
		);
	},
	trim: (distance, along) => {
		if (distance < 0) return "0";
		if (distance > 9) return null;
		if (distance === 0 || distance === 9) return "0";
		if (distance === 1) return "T";
		if (distance === 8) return "V";
		return along % 8 < 4 ? "W" : "E";
	},
	dimmed: { G: "H", H: "I", I: "J", T: "U", U: "V", W: "U" },
	jamb: (across, y) => {
		let isWide = (y > 2 && y < 15) || y > 50;
		let edge = isWide ? 15 : 12;
		if (across > edge || y < 2) return null;
		if (across === 0 || across === edge || y === 2 || y === 15 || y === 50 || y === 63) return "0";
		if (isWide) return y === 3 || y === 51 ? "T" : band(across, [[10, "U"]], "V");
		return band(
			across,
			[
				[3, "p"],
				[8, "q"],
			],
			"r",
		);
	},
	beyond: "X",
};

/** The sun in the middle of the largest slabs, by the pixels from its center. */
function sunAt(across: number, down: number): string | null {
	let far = Math.hypot(across, down);
	if (far > 27) return null;
	if (far > 25) return "h";
	if (far < 7) return far > 5 ? "i" : "h";
	let turn = (Math.atan2(down, across) / Math.PI + 1) * 6;
	let ray = Math.abs((turn % 1) - 0.5) * 2;
	if (far < 22 - ray * 12) return Math.floor(turn) % 2 === 0 ? "i" : "h";
	return null;
}

/** The floor: small warm stones in rows, a border on some slabs and a sun over the largest. */
function drawMosaic(sides: string, tone: 0 | 1, salt: number, shape: SlabShape): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (shaded === 0) return "d";
			let [column, row] = [x >> 2, y >> 2];
			let isJoint = x % 4 === 3 || y % 4 === 3;
			let worn = grain(column, row, salt + 65);
			if (isJoint) return "c";
			if (shape.startsWith("large") && worn > 0.1) {
				let across = shape.endsWith("w") ? x - TILE : x;
				let down = shape.includes("-n") ? y - TILE : y;
				let key = sunAt(across + 0.5, down + 0.5);
				if (key !== null) return key;
			}
			let edge = Math.min(lit, shaded);
			if (tone === 1 && !shape.startsWith("large") && edge > 3 && edge < 8)
				return (column + row) % 2 === 0 ? "h" : "e";
			return band(
				worn,
				[
					[0.14, "c"],
					[0.4, "e"],
					[0.93, "a"],
				],
				"b",
			);
		})
		.tile();
}

/** The way through a door: two broad steps with an edge of gold. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 16;
			let key = "TUbbbbbbbbaaccd0"[across]!;
			return key === "b" && grain(x >> 2, y >> 2, 66) < 0.16 ? "a" : key;
		})
		.tile();
}

/** The floor of the basin: stones as blue as the sea, with a wave of white that says what comes. */
function drawBasin(): Grid {
	return new Sketch()
		.each((x, y) => {
			if (x % 4 === 3 || y % 4 === 3) return "J";
			let [column, row] = [x >> 2, y >> 2];
			let crest = [1, 0, 0, 1, 2, 3, 3, 2][column]!;
			if (row % 4 === crest) return row > 3 ? "l" : "W";
			return grain(column, row, 67) < 0.3 ? "k" : "l";
		})
		.tile();
}

/** The rim of the basin on one of its sides, sunk under the floor around it. */
function drawRim(side: "n" | "e" | "s" | "w"): Grid {
	return new Sketch()
		.each((x, y) => {
			let distance = { n: y, e: TILE - 1 - x, s: TILE - 1 - y, w: x }[side];
			let isShaded = side === "n" || side === "w";
			if (distance > 4) return null;
			return (isShaded ? "TV00S" : "TUV0.")[distance]!.replace(".", "J");
		})
		.tile();
}

/** Half of the floodgate in the far wall: bars of bronze in a frame of gold, or raised with the dark behind. */
function drawGate(half: 0 | 1, isOpen: boolean): Sketch {
	return drawFace().each((column, y) => {
		let x = column + half * TILE;
		let side = Math.min(x, 63 - x);
		if (side < 5 || y < 15) return null;
		if (side < 11 || y < 21) {
			if (side === 5 || y === 15 || (side === 10 && y > 20) || (y === 20 && side > 9)) return "0";
			if (y === 16 || (side === 6 && x < 32)) return "T";
			return x < 32 || y < 19 ? "U" : "V";
		}
		if (isOpen && y > 28) return y > 60 ? "J" : "Z";
		if (y === 62 || (y - 21) % 12 === 0) return "0";
		if ((y - 21) % 12 < 3) return (y - 21) % 12 === 1 ? "t" : "v";
		let bar = (x - 11) % 6;
		if (bar > 3) return "Z";
		return ["0", "t", "u", "v"][bar]!;
	});
}

/** A lamp of green glass set in gold, by its center, with its half size. */
function drawLamps(pieces: ReadonlyArray<readonly [x: number, y: number, half: number]>): Grid {
	let sketch = new Sketch();
	for (let [cx, cy, half] of pieces) {
		sketch.each((x, y) => {
			let far = Math.abs(x - cx) + Math.abs(y - cy) * 0.8;
			if (far > half + 4) return null;
			if (far > half + 3) return "0";
			if (far > half + 1) return x < cx ? "T" : "V";
			if (far > half) return "0";
			return band(
				far - (cx - x + cy - y) * 0.3,
				[
					[half * 0.4, "1"],
					[half * 0.9, "2"],
				],
				"3",
			);
		});
	}
	return sketch.tile();
}

/** A column in the middle of a room: red, wider at its head, with rings of gold. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 14 || y > 55) return null;
			let half = 12 - ((y - 14) / 41) * 3.4;
			let off = Math.abs(x - 15.5);
			if (off > half) return null;
			if (off > half - 1.1) return "0";
			let key = band(
				(x - 15.5) / half,
				[
					[-0.5, "p"],
					[0.3, "q"],
				],
				"r",
			);
			if (y > 21 && y < 26) return { p: "T", q: "U", r: "V" }[key]!;
			return y < 21 ? "0" : key;
		})
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 16, (y - 11) / 9);
			if (far < 1) {
				if (far > 0.92) return "0";
				if (far > 0.76) return "T";
				if (far > 0.68) return "V";
				return (Math.floor((Math.atan2(y - 11, x - 15.5) / Math.PI + 1) * 6) & 1) === 0 ? "C" : "B";
			}
			let below = Math.hypot((x - 15.5) / 16, (y - 16) / 9);
			if (y < 11 || below > 1) return null;
			return below > 0.92 ? "0" : band(x, [[18, "U"]], "V");
		})
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 14, (y - 56) / 7);
			if (y < 52 || far > 1) return null;
			if (far > 0.9) return "0";
			return y < 56 ? "T" : band(x, [[18, "U"]], "V");
		});
}

/** The dark past the walls, with a few bricks that still catch some light. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let course = Math.floor(y / 8);
			let across = (x + (course % 2) * 8) % TILE;
			if (index === 0 || grain(across >> 4, course, index + 68) < 0.72) return "X";
			if (across % 16 === 15 || y % 8 === 7) return "X";
			return y % 8 === 0 ? "Y" : "Z";
		})
		.tile();
}

const SHARD: Grid = ["00..", "0W0.", "0UW0", ".000"];
const STONES: Grid = ["ww.kk", "ww.kk", ".....", ".pp..", ".pp.."];
const WEED: Grid = ["..n...n.", ".nm..nm.", "..mn.m..", "n.m.mn.n", ".mmmmmm."];
const COIN: Grid = [".00.", "0TU0", "0UV0", ".00."];

/** Its tiles, with the water of the flood under names of its own, which the Abyss has too. */
function drawTiles(): TileSet {
	return {
		...nameSlabs(drawMosaic),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks(
			"crack",
			[0, 1, 2, 3].map((index) => DUNGEON_TILES[`crack-${index}`]!),
		),
		...nameMarks("moss", [
			drawScatter([
				[WEED, 3, 4],
				[WEED, 17, 11],
			]),
			drawScatter([
				[WEED, 12, 20],
				[STONES, 22, 9],
			]),
			drawScatter([
				[WEED, 20, 22],
				[WEED, 6, 14],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[STONES, 6, 7],
				[SHARD, 21, 18],
			]),
			drawScatter([
				[STONES, 19, 20],
				[STONES, 9, 13],
			]),
			drawScatter([
				[SHARD, 9, 10],
				[COIN, 18, 21],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1).stamp(LION, 4, 28)),
		...halves("face-2", drawFace(2)),
		...halves(
			"face-3",
			drawFace(3).each((x, y) =>
				y > 26 && y < 46 && grain(x >> 3, y >> 2, 69) < 0.34 && x > 3 && x < 28
					? band(grain(x, y, 70), [[0.3, "V"]], "J")
					: null,
			),
		),
		...halves("post", drawPost()),
		...halves("niche", drawNiche()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawLamps([[15, 17, 6]]),
		"vein-1": drawLamps([
			[9, 18, 4],
			[23, 18, 4],
		]),
		"vein-2": drawLamps([[17, 16, 7]]),
		...halves("pillar", drawPillar()),
		basin: drawBasin(),
		"basin-n": drawRim("n"),
		"basin-e": drawRim("e"),
		"basin-s": drawRim("s"),
		"basin-w": drawRim("w"),
		...halves("gate-shut-0", drawGate(0, false)),
		...halves("gate-shut-1", drawGate(1, false)),
		...halves("gate-open-0", drawGate(0, true)),
		...halves("gate-open-1", drawGate(1, true)),
	};
}

/** Its colors: glazed blue and gold on the walls, clay and cream on the floor. */
const PALETTE: Palette = {
	...SHADES,
	1: "#f4fff0",
	2: "#7cf0b8",
	3: "#2c9c80",
	a: "#6c4640",
	b: "#865c4c",
	c: "#4a2e30",
	d: "#30202a",
	e: "#5c3838",
	f: "#a47858",
	h: "#b08a60",
	i: "#8c3c38",
	k: "#2c4870",
	l: "#385c88",
	A: "#90b8f8",
	B: "#5c88e0",
	C: "#4068c4",
	D: "#3050a0",
	E: "#203470",
	G: "#4468b8",
	H: "#34509c",
	I: "#283c7c",
	J: "#1c2850",
	T: "#ffe08c",
	U: "#d89c44",
	V: "#8c5c30",
	W: "#fff0d0",
	p: "#d46048",
	q: "#a83c38",
	r: "#702830",
	t: "#94c0a0",
	u: "#5c8c78",
	v: "#345850",
	w: "#e8d8b8",
	m: "#3c7848",
	n: "#64a858",
	y: "#7cf0b8",
	X: "#0e1024",
	Y: "#22285048",
	Z: "#080a18",
};

/** The flood's own copy of the tiles of shallow water. */
function drawFlood(): ReturnType<typeof drawTerrain> {
	let { palette, tiles } = drawTerrain("water");
	let named = Object.entries(tiles).map(([name, grid]) => [name.replace("water", "flood"), grid]);
	return { palette, tiles: Object.fromEntries(named) as TileSet };
}

/** The look of the Sunken Temple. */
export const TEMPLE_LOOK: StyleLook = {
	draw: () => ({
		...joinKits({ tiles: drawTiles(), palette: PALETTE }, drawFlood()),
		light: {
			night: { color: "#060818", strength: 0.95 },
			vein: {
				reach: [
					[22, 1],
					[30, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#74f0c0",
				rings: [
					[9, 0.24],
					[18, 0.14],
					[30, 0.07],
				],
				pace: 0.09,
			},
			floor: null,
		},
	}),
};
