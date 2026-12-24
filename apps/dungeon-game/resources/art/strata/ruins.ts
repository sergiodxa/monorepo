/**
 * The flooded ruins: halls of pale stone carved with waves, over a mosaic floor that the water covers.
 * Weeds hang where it drips, and pearls in their shells shine where the caves have crystal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { DUNGEON_TILES } from "../tiles";

import type { Stratum } from "./stratum";
import type { SlabShape } from "./texture";
import type { Skin } from "./walls";

import { drawPatch, drawScatter, edgesOf, nameMarks, nameSlabs, SHADES, SHADOWS } from "./texture";
import { drawWalls, halves } from "./walls";

/** The wave carved along the top of the walls, sixteen pixels wide. */
const WAVE: Grid = [
	"....EEEEE.......",
	"..EEBBBBDE......",
	".EBBEEEEBDE.....",
	".EBEDCCDEBD.....",
	"EBBEDCEBEBDE....",
	"EBE.DDEBEBDE...E",
	"BBE..EEEBDEBEEEB",
	"BE....EBBEEBBBBB",
];

/** Large blocks laid without mortar, two rows of them, each one smooth with a worn corner. */
function blockAt(x: number, y: number, salt: number): string {
	let course = Math.floor(y / 14);
	let across = (x + (course % 2) * 16) % TILE;
	let down = y % 14;
	if (down === 13) return "E";
	if (across === 31) return "E";
	if (down === 0) return "A";
	if (across === 0) return "B";
	if (down === 12 || across === 30) return "D";
	let chance = grain(x >> 1, y >> 1, salt + course * 3 + 80);
	if (chance < 0.05) return "D";
	return chance > 0.94 ? "B" : "C";
}

/** The far wall: a frieze of waves, blocks, and the line that the water left on them. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 3) return "0";
			if (y < 5) return "E";
			if (y < 7) return y === 5 ? "T" : "B";
			if (y < 19) return "C";
			if (y < 21) return y === 19 ? "T" : "D";
			if (y > 54) {
				if (y === 63) return "0";
				if (y === 55) return "E";
				if (y === 56) return "T";
				return y > 60 ? "D" : "B";
			}
			let key = blockAt(x, y - 21, salt);
			let line = 44 + Math.round(Math.sin((x / TILE) * Math.PI * 4) * 1.4);
			if (y > line && (key === "C" || key === "D")) {
				return grain(x >> 1, y, 81) < 0.24 ? "M" : key.replace("C", "D");
			}
			return key;
		})
		.stamp(WAVE, 0, 9)
		.stamp(WAVE, 16, 9);
}

/** Weeds that hang over the wall from its frieze. */
function drawWeeds(sketch: Sketch): Sketch {
	return sketch.each((x, y) => {
		let strand = Math.floor(x / 3);
		let reach = 16 + grain(strand, 0, 82) * 30 * Math.sin((x / TILE) * Math.PI);
		if (y < 17 || y > reach + 3 || (x + (y >> 2)) % 3 === 2) return null;
		return band(
			grain(x, y >> 1, 83),
			[
				[0.3, "M"],
				[0.75, "m"],
			],
			"n",
		);
	});
}

/** The keys across one flute of a column, darker the further it is from the light. */
function fluteAt(x: number, lit: number): string {
	if (x < lit) return "TAB";
	return x < 19 ? "ABC" : "BCD";
}

/** Half of a fluted column, set against the wall between its capital and its base. */
function drawPost(): Sketch {
	return drawFace()
		.each((x, y) => {
			if (y < 13 || y > 52 || x < 6 || x > 25) return null;
			if (x === 6 || x === 25) return "0";
			let line = (x - 7) % 4;
			if (line === 3) return "E";
			let keys = fluteAt(x, 13);
			return keys[line]!;
		})
		.fill(3, 4, 26, 9, "0")
		.fill(4, 5, 24, 3, "T")
		.fill(4, 8, 24, 3, "B")
		.fill(6, 11, 20, 1, "D")
		.fill(3, 52, 26, 11, "0")
		.fill(4, 53, 24, 3, "A")
		.fill(4, 56, 24, 1, "E")
		.fill(4, 57, 24, 5, "B")
		.fill(22, 57, 6, 5, "D");
}

/** An arched niche with an urn in it. */
function drawNiche(): Sketch {
	let urn = [
		"...00000...",
		"..0TAABD0..",
		"...0BCD0...",
		"..00BCD00..",
		".0TABBCCD0.",
		"0TAoooooDD0",
		"0TABBBCCDD0",
		"0ABoooooDD0",
		".0ABBCCDD0.",
		"..0ABCDD0..",
		"...0BCD0...",
		"..0TABBD0..",
		"..0000000..",
	];
	return drawFace()
		.each((x, y) => {
			if (y < 21 || y > 53) return null;
			let far = Math.hypot(x - 15.5, Math.min(0, y - 34));
			if (far > 13) return null;
			if (y > 50) return y === 51 ? "T" : "B";
			if (far > 12 || (far > 8.6 && far < 9.6)) return "0";
			if (far >= 9.6) return x < 16 ? "T" : "D";
			return x < 10 || y < 31 ? "0" : "Z";
		})
		.stamp(urn, 10, 38);
}

const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		let joint = along % 16;
		if (distance > 5 && joint === 15) return "J";
		if (distance > 5 && joint === 0) return "G";
		if (distance < 5) return "0GGHI"[distance]!;
		if (distance > 14) return "I";
		return grain(distance, along, 84) < 0.07 ? "I" : "H";
	},
	trim: (distance) => (distance < 0 ? "0" : ("0TTTUUUUVV0"[distance] ?? null)),
	dimmed: { G: "H", H: "I", I: "J" },
	jamb: (across, y) => {
		let isWide = (y > 2 && y < 15) || y > 49;
		let edge = isWide ? 15 : 12;
		if (across > edge || y < 2) return null;
		if (across === 0 || across === edge || y === 2 || y === 15 || y === 49 || y === 63) return "0";
		if (isWide) return y === 3 || y === 50 ? "T" : band(across, [[11, "U"]], "V");
		return ["U", "T", "T", "V"][across % 4]!;
	},
	beyond: "X",
};

/** The great wheel in the mosaic, by the pixels from its center: rings of waves around a star. */
function wheelAt(across: number, down: number): string | null {
	let far = Math.hypot(across, down);
	if (far > 27) return null;
	if (far > 25 || (far > 16 && far < 17.4)) return "p";
	let turn = (Math.atan2(down, across) / Math.PI + 1) * 8;
	if (far > 17) return Math.floor(turn) % 2 === 0 ? "q" : "r";
	let ray = Math.abs((turn % 2) - 1);
	return far < 4 + ray * 11 ? "p" : "r";
}

/** The floor: small square stones in rows, with the wheel over the largest slabs. */
function drawMosaic(sides: string, tone: 0 | 1, salt: number, shape: SlabShape): Grid {
	let isWheel = shape.startsWith("large");
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (shaded === 0) return "d";
			if (lit === 0) return "b";
			let [column, row] = [x >> 2, y >> 2];
			let isJoint = x % 4 === 3 || y % 4 === 3;
			let worn = grain(column, row, salt + 85);
			if (isWheel && worn > 0.12) {
				let across = shape.endsWith("w") ? x - TILE : x;
				let down = shape.includes("-n") ? y - TILE : y;
				let key = wheelAt(across + 0.5, down + 0.5);
				if (key !== null) return isJoint && key !== "p" ? "c" : key;
			}
			let edge = Math.min(lit, shaded);
			if (!isWheel && edge > 3 && edge < 8 && tone === 1) return isJoint ? "c" : "r";
			if (isJoint) return "c";
			return band(
				worn,
				[
					[0.1, "c"],
					[0.3, "e"],
					[0.94, "a"],
				],
				"b",
			);
		})
		.tile();
}

/** Two broad steps that the water wore. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 16;
			let key = "UUVVVVVVVVIIJJ00"[across]!;
			return key === "V" && grain(x >> 1, y, 86) < 0.08 ? "I" : key;
		})
		.tile();
}

const SHELL: Grid = ["..oo..", ".oABo.", "oABABo", "oBABDo", ".oooo."];
const SHARD: Grid = ["oo...", "oABo.", ".oBDo", "..oo."];
const WEED: Grid = [
	"..n......n..",
	".nm..n...mn.",
	"..mn.m..nm..",
	"n..m.mn.m..n",
	"mn.mmm.mm.nm",
	".mMmMmmMmMm.",
	"..MMmMMmMM..",
];

/** A pearl in its shell, by its center, with its half size. */
function drawPearls(pieces: ReadonlyArray<readonly [x: number, y: number, half: number]>): Grid {
	let sketch = new Sketch();
	for (let [cx, cy, half] of pieces) {
		sketch.each((x, y) => {
			let across = (x - cx) / (half * 1.7);
			let down = (y - cy) / (half * 1.45);
			let far = Math.hypot(across, down);
			if (far > 1.18) return null;
			if (far > 1) return "0";
			let pearl = Math.hypot(x - cx, y - cy - half * 0.25) / (half * 0.72);
			if (pearl < 1) return x - cx + (y - cy) < -half * 0.2 ? "1" : "2";
			if (pearl < 1.3) return "0";
			let rib = Math.abs(Math.sin(Math.atan2(y - cy - half * 2, x - cx) * 12));
			if (rib < 0.35) return "D";
			return down < 0 ? "A" : "3";
		});
	}
	return sketch.tile();
}

/** A round column that holds the roof, fluted, with a broad head. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 26 || y > 53 || x < 6 || x > 25) return null;
			if (x === 6 || x === 25) return "0";
			if (y < 30) return "E";
			let line = (x - 7) % 4;
			if (line === 3) return x > 20 ? "J" : "E";
			let keys = fluteAt(x, 12);
			let key = keys[line]!;
			return y > 46 && grain(x, y >> 1, 87) < 0.3 ? "m" : key;
		})
		.each((x, y) => {
			let [across, down] = [(x - 15.5) / 16, (y - 13) / 9];
			let top = Math.hypot(across, down);
			if (top < 1) {
				if (top > 0.93) return "T";
				if (top > 0.72) return "B";
				if (top > 0.66) return "D";
				return grain(x, y, 88) < 0.06 ? "D" : "C";
			}
			let below = Math.hypot(across, (y - 20) / 9);
			if (y > 12 && below < 1)
				return below > 0.93
					? "0"
					: band(
							x,
							[
								[9, "A"],
								[21, "C"],
							],
							"D",
						);
			return top < 1.08 || (y > 12 && below < 1.05) ? "0" : null;
		})
		.each((x, y) => {
			let base = Math.hypot((x - 15.5) / 16, (y - 55) / 8);
			if (y < 51 || base > 1) return null;
			if (base > 0.93) return "0";
			if (y < 54 && x > 6 && x < 25) return "E";
			return band(
				x,
				[
					[8, "T"],
					[18, "B"],
				],
				"D",
			);
		});
}

/** The dark past the walls, where some blocks can be made out. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 89) > 0.993 ? "Y" : "X";
			let top = 6 + index * 3;
			let isBlock = x > 4 && x < 26 - index * 2 && y >= top && y < top + 10;
			if (!isBlock) return "X";
			if (y === top || x === 5) return "Y";
			return y === top + 9 || x === 25 - index * 2 ? "Z" : "X";
		})
		.tile();
}

/** Its tiles. */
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
				[WEED, 2, 3],
				[WEED, 14, 9],
			]),
			drawPatch(
				[
					[9, 9, 8, 5],
					[18, 13, 6, 4],
				],
				"nmM",
				11,
			),
			drawScatter([
				[WEED, 9, 20],
				[SHELL, 22, 23],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[SHARD, 7, 8],
				[SHARD, 20, 19],
			]),
			drawScatter([
				[SHELL, 18, 8],
				[SHARD, 6, 22],
			]),
			drawScatter([[SHELL, 9, 15]]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace()),
		...halves(
			"face-1",
			drawFace(5).stamp(
				DUNGEON_TILES["crack-1"]!.map((row) => row.replaceAll("d", "0").replaceAll("b", "B")),
				0,
				22,
			),
		),
		...halves("face-2", drawWeeds(drawFace(9))),
		...halves(
			"face-3",
			drawFace(3)
				.each((x, y) => {
					let off = x - 17 - Math.round(Math.sin(y / 5));
					if (y < 24 || off < 0 || off > 3) return null;
					if (grain(off, y >> 1, 90) > 0.6) return "u";
					return off === 0 || off === 3 ? "w" : "v";
				})
				.fill(14, 21, 10, 5, "0")
				.fill(15, 22, 8, 3, "Z"),
		),
		...halves("post", drawPost()),
		...halves("niche", drawNiche()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": drawBeyond(3),
		"vein-0": drawPearls([
			[15, 17, 6],
			[25, 24, 3.4],
		]),
		"vein-1": drawPearls([
			[21, 16, 5],
			[10, 21, 5],
		]),
		"vein-2": drawPearls([
			[12, 16, 5.4],
			[22, 22, 4],
			[6, 25, 2.6],
		]),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: sand on the walls, deep teal on the floor. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fffaf6",
	2: "#ffc8dc",
	3: "#c87c9c",
	a: "#2f5660",
	b: "#477880",
	c: "#25444f",
	d: "#182d38",
	e: "#294b57",
	f: "#69a09c",
	p: "#a08a60",
	q: "#3c7484",
	r: "#234452",
	A: "#f0dcb4",
	B: "#d0b48c",
	C: "#b0926f",
	D: "#8a6e58",
	E: "#5c4840",
	G: "#c4a67e",
	H: "#9c7f62",
	I: "#74594a",
	J: "#483832",
	T: "#fff2d0",
	U: "#dcc298",
	V: "#9c7f62",
	X: "#14212a",
	Y: "#20333d",
	Z: "#0e171e",
	m: "#3f8f6c",
	n: "#7ccc8c",
	M: "#28604f",
	o: "#1b2630",
	u: "#e4fbff",
	v: "#7cc8dc",
	w: "#4a94b4",
};

/** The flooded ruins. */
export function createRuins(): Stratum {
	return {
		tiles: drawTiles(),
		palette: PALETTE,
		light: {
			night: { color: "#040d16", strength: 0.95 },
			vein: {
				reach: [
					[24, 1],
					[31, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#ffa8d0",
				rings: [
					[9, 0.2],
					[18, 0.12],
					[30, 0.06],
				],
				pace: 0.1,
			},
			floor: null,
		},
	};
}
