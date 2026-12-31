/**
 * The Abandoned Mine: rough stone the color of rust held up by beams, planks over the dirt, veins of gold that
 * still glow, and the rails with the mouths their cart comes out of.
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

/** The keys across a beam as thick as a hand, from its lit edge to its shaded one. */
const BEAM = "0TUUUUVUV0";

/** The key of a beam at a place across it and along it, with its grain and its cracks. */
function timberAt(across: number, along: number, salt: number): string {
	let key = BEAM[across] ?? "0";
	if (key !== "U") return key;
	return grain(across, (along + salt * 7) >> 3, salt + 80) < 0.24 ? "V" : key;
}

/** Rough stone in ledges that lean, lit where each one turns to the light. */
function stoneAt(x: number, y: number, salt: number): string {
	let slope = Math.round(Math.sin((x / TILE) * Math.PI * 2) * 2 + drift(x, y % TILE, salt) * 5);
	let ledge = (y + slope + 64) % 13;
	let row = Math.floor((y + slope + 64) / 13);
	let split = (x + row * 11 + Math.round(drift(x, (y + 9) % TILE, 1) * 4)) % 16;
	if (ledge === 0) return "0";
	if (split === 0 && ledge > 1) return "E";
	if (ledge === 1) return "A";
	if (split === 1 && ledge < 9) return "B";
	if (ledge > 10) return "E";
	let chip = grain(x >> 1, y >> 1, row + salt);
	if (ledge > 8) return "D";
	return band(
		chip,
		[
			[0.14, "D"],
			[0.88, "C"],
		],
		"B",
	);
}

/** The far wall: stone under the beam that runs along the whole gallery, and rubble at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 3) return "0";
		if (y < 13) return timberAt(y - 3, x, 0);
		if (y < 16) return "0";
		if (y > 56) {
			let heap = 63 - y - Math.round(grain(x >> 2, 0, 90) * 5);
			if (y === 63) return "0";
			if (heap < 0) return grain(x >> 1, y >> 1, 91) > 0.6 ? "B" : "D";
			if (heap === 0) return "0";
		}
		let isEdge = x < 3 || x > 28;
		return stoneAt(x, y, isEdge ? 0 : salt);
	});
}

/** A prop that holds the beam: a post with its braces, over the stone. */
function drawPost(): Sketch {
	return drawFace()
		.each((x, y) => {
			if (y < 12 || y > 28) return null;
			let brace = Math.abs(x - 15.5) - (28 - y) * 0.85 - 2;
			if (brace < 0 || brace > 5) return null;
			if (brace < 1 || brace > 4) return "0";
			return x < 16 ? "U" : "V";
		})
		.each((x, y) => (x > 10 && x < 21 && y > 12 && y < 62 ? timberAt(x - 11, y, 2) : null))
		.fill(8, 58, 16, 6, "0")
		.fill(9, 59, 14, 1, "T")
		.fill(9, 60, 14, 2, "U")
		.fill(9, 62, 14, 1, "V")
		.stamp(["00", "yT"], 13, 18)
		.stamp(["00", "yT"], 17, 18)
		.stamp(["00", "yT"], 15, 52);
}

/** A shelf cut in the stone, with the helmet and the pick somebody left. */
function drawShelf(): Sketch {
	return drawFace()
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 12, (y - 34) / 14);
			if (far > 1.1 || y > 45) return null;
			if (far > 1) return "0";
			return y < 25 || x < 6 ? "0" : "Z";
		})
		.fill(3, 44, 26, 1, "T")
		.fill(3, 45, 26, 2, "U")
		.fill(3, 47, 26, 1, "0")
		.stamp(
			[
				"....0000....",
				"..00TTyy00..",
				".0TTTTyyyy0.",
				".0T11yyyyV0.",
				"0TT11yyyyVV0",
				"000000000000",
			],
			5,
			38,
		)
		.stamp(
			[
				".000.....",
				"0ABB00...",
				".00CDD0..",
				"...0UD0..",
				"...0U0D0.",
				"..0U0.0D0",
				"..0U0..00",
				".0U0.....",
				".0U0.....",
				"0U0......",
				"000......",
			],
			18,
			33,
		);
}

/** What the walls are made of. A prop stands out of a side wall once on every tile. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0) return "0";
		let post = along - 10;
		if (post >= 0 && post < 10) {
			let key = BEAM[post]!;
			return distance > 16 ? "0" : ({ T: "T", U: "U", V: "V" }[key] ?? "0");
		}
		let row = (along + 4) % 11;
		if (row === 0) return "0";
		let key = "0GGHHHHHHHHHIIIJJ0"[distance]!;
		if (row === 1 && key === "H") return "G";
		return grain(along >> 1, distance >> 1, 93) < 0.2 && key === "H" ? "I" : key;
	},
	trim: (distance, along) => {
		if (distance < 1) return "0";
		if (distance > 8) return null;
		if (distance === 8) return "0";
		if (distance > 5) return grain(along >> 1, distance, 94) > 0.4 ? "J" : "X";
		return distance === 1
			? "G"
			: band(
					grain(along >> 1, distance >> 1, 95),
					[
						[0.4, "I"],
						[0.86, "H"],
					],
					"G",
				);
	},
	dimmed: { G: "H", H: "I", I: "J", T: "U", U: "V" },
	jamb: (across, y) => {
		if (y < 3) return null;
		if (y < 15 && across < 19) {
			if (y === 3 || y === 14 || across === 18 || across === 0) return "0";
			return timberAt(y - 4, across, 4);
		}
		return across > 9 ? null : timberAt(across, y, 5);
	},
	beyond: "X",
};

/** The floor: trodden dirt with the stones that stick out of it, or planks where a slab is a long one. */
function drawDirt(sides: string, tone: 0 | 1, salt: number, shape: string): Grid {
	if (tone === 1 && (shape.startsWith("wide") || shape.startsWith("tall")))
		return drawPlanks(sides, salt, shape.startsWith("tall"));
	return new Sketch()
		.each((x, y) => {
			let damp = drift(x, y, salt);
			let chance = grain(x, y, salt + 40);
			if (chance > 0.985) return "b";
			if (chance < 0.02) return "c";
			let clod = grain(x >> 2, y >> 1, salt + 41);
			if (damp > 0.6) return clod > 0.8 ? "b" : "e";
			return damp < 0.34 && clod > 0.35 ? "c" : "a";
		})
		.each((x, y) => {
			for (let stone = 0; stone < 2; stone++) {
				let [cx, cy] = [5 + grain(stone, salt, 42) * 22, 5 + grain(stone, salt, 43) * 22];
				let far = Math.hypot((x - cx) / 3.4, (y - cy) / 2.4);
				if (far > 1) continue;
				if (far > 0.72) return y > cy ? "d" : "f";
				return "b";
			}
			return null;
		})
		.tile();
}

/** Planks over the dirt, with their nails and the odd one missing a corner. */
function drawPlanks(sides: string, salt: number, isTall: boolean): Grid {
	return new Sketch()
		.each((column, row) => {
			let [along, across] = isTall ? [row, column] : [column, row];
			let { lit, shaded } = edgesOf(sides, column, row);
			let plank = Math.floor((across - 1) / 10);
			let within = (across - 1) % 10;
			if (across === 0 || across > 30) return "d";
			let ends = (isTall ? sides.includes("n") : sides.includes("w")) ? 1 + plank : -1;
			let far = (isTall ? sides.includes("s") : sides.includes("e")) ? 30 - ((plank * 2) % 3) : 99;
			if (along <= ends || along >= far) return grain(along, across, salt) > 0.5 ? "c" : "d";
			if (Math.min(lit, shaded) < 0) return "d";
			if (within === 9) return "d";
			let nail = (along === ends + 3 || along === far - 3) && (within === 2 || within === 6);
			if (nail) return "d";
			if (within === 0) return "p";
			let vein = grain(along >> 3, across, salt + 44);
			return band(
				vein,
				[
					[0.22, "r"],
					[0.94, "q"],
				],
				"p",
			);
		})
		.tile();
}

/** The way through a door: two beams across it. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [along, across] = isTurned ? [y, x] : [x, y];
			let line = across % 16;
			if (line < 9) {
				if (line === 0) return "p";
				if (line === 8) return "d";
				return grain(along >> 3, line, 45) < 0.24 ? "r" : "q";
			}
			return grain(x, y, 46) < 0.12 ? "c" : "a";
		})
		.tile();
}

/** Lines of ore that branch over the stone: a dark lip, gold inside, and sparks where it is thickest. */
function drawOre(lines: ReadonlyArray<ReadonlyArray<readonly [x: number, y: number]>>): Grid {
	let farFrom = (x: number, y: number) =>
		Math.min(
			...lines.flatMap((line) =>
				line.slice(1).map(([toX, toY], index) => {
					let [fromX, fromY] = line[index]!;
					let [dx, dy] = [toX - fromX, toY - fromY];
					let share = ((x - fromX) * dx + (y - fromY) * dy) / (dx * dx + dy * dy);
					let at = Math.min(1, Math.max(0, share));
					return Math.hypot(x - fromX - dx * at, y - fromY - dy * at) + at * 0.5;
				}),
			),
		);
	return new Sketch()
		.each((x, y) => {
			let far = farFrom(x, y) + grain(x >> 1, y >> 1, 47) * 1.1;
			if (far > 4) return null;
			if (far > 3) return "0";
			if (far > 2.1) return "3";
			if (far > 1.1) return "2";
			return grain(x, y, 48) > 0.5 ? "1" : "2";
		})
		.tile();
}

/** A prop in the middle of a room: a trunk with a beam across its head, wedged on stones. */
function drawProp(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 14 || y > 55) return null;
			return x > 9 && x < 22 ? ("0TTUUUUVUVV0"[x - 10] ?? null) : null;
		})
		.each((x, y) => {
			if (y < 5 || y > 16) return null;
			if (y === 5 || y === 16 || x === 0 || x === 31) return "0";
			if (x < 4) return x === 1 ? "T" : "q";
			return timberAt(Math.min(8, Math.max(1, y - 5)), x, 6);
		})
		.each((x, y) => {
			let far = Math.min(
				Math.hypot((x - 8) / 7, (y - 57) / 5.6),
				Math.hypot((x - 23) / 8, (y - 57) / 6),
				Math.hypot((x - 15.5) / 7, (y - 59) / 4.6),
			);
			if (far > 1 || y > 63) return null;
			if (far > 0.84) return "0";
			return y < 55 ? "A" : band(far, [[0.5, "C"]], "D");
		})
		.stamp(["V0", "V0", "V0"], 14, 25)
		.stamp(["yyyyyyyyyy", "VyVyVyVyVy", "yyyyyyyyyy"], 11, 36);
}

/** The dark past the walls, with some ore too far to dig. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 49) > 0.992 ? "Y" : "X";
			let line = (y + Math.round(Math.sin(x / 5 + index) * 2) + index * 5) % 16;
			if (line === 0 && grain(x >> 3, y >> 4, index) > 0.55) return "Y";
			return line === 1 && grain(x >> 3, (y - 1) >> 4, index) > 0.55 ? "Z" : "X";
		})
		.tile();
}

/** A stretch of rail: its sleepers, and the two bars that shine where wheels have polished them. */
function drawRail(isDown: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [along, across] = isDown ? [y, x] : [x, y];
			let bar = [6, 22].find((from) => across >= from && across < from + 4);
			if (bar !== undefined) return ["i", "N", "K", "S"][across - bar]!;
			let sleeper = along % 16;
			if (across < 3 || across > 28 || sleeper > 7) return null;
			if (across === 3 || across === 28 || sleeper === 7) return "0";
			if (sleeper === 0) return "p";
			return grain(along, across >> 3, 50) < 0.2 ? "r" : "q";
		})
		.tile();
}

/** The mouth of the tunnel in the far wall: a frame of beams around the dark, with the rail going in. */
function drawMouth(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 22) return null;
		if (y < 31) return timberAt(y - 22, x, 7);
		let side = Math.min(x, 31 - x);
		if (side < 5) return "0TUV0"[side]!;
		return y > 60 && side > 5 && side < 10 ? "K" : "Z";
	});
}

/** The same mouth in a side wall, which shows only as far as the wall is deep. */
function drawSideMouth(): Grid {
	return new Sketch()
		.each((x, y) => {
			let deep = TILE - 1 - x;
			if (deep > 17) return null;
			if (y < 5 || y > 26) return "0TUV0"[y < 5 ? y : 31 - y] ?? "0";
			return "Z";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let sideMouth = drawSideMouth();
	let splinters: Grid = ["pq....", ".pqqr.", "...rr0"];
	let coal: Grid = [".0E0.", "0DE00", "0E000", ".000."];
	let nugget: Grid = [".2.", "213", ".3d"];
	return {
		...nameSlabs(drawDirt),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[coal, 5, 6],
				[coal, 9, 9],
				[coal, 4, 11],
			]),
			drawScatter([
				[coal, 18, 19],
				[nugget, 14, 23],
			]),
			drawScatter([
				[coal, 6, 26],
				[coal, 12, 27],
				[coal, 24, 25],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[splinters, 7, 9],
				[nugget, 21, 17],
			]),
			drawScatter([
				[splinters, 19, 21],
				[coal, 8, 14],
			]),
			drawScatter([
				[nugget, 11, 10],
				[splinters, 16, 24],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawShelf()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawOre([
			[
				[6, 7],
				[14, 12],
				[17, 20],
				[27, 25],
			],
			[
				[17, 20],
				[10, 26],
			],
		]),
		"vein-1": drawOre([
			[
				[25, 6],
				[18, 13],
				[8, 15],
			],
			[
				[18, 13],
				[21, 25],
			],
		]),
		"vein-2": drawOre([
			[
				[8, 25],
				[13, 16],
				[23, 11],
			],
			[
				[13, 16],
				[23, 24],
			],
		]),
		...halves("pillar", drawProp()),
		"rail-x": drawRail(false),
		"rail-y": drawRail(true),
		...halves("rail-mouth-up", drawMouth()),
		"rail-mouth-left": sideMouth,
		"rail-mouth-right": flip(sideMouth),
	};
}

/** Its colors: rust on the stone, old wood, and dirt that has seen no sun. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fff8d0",
	2: "#ffc848",
	3: "#c8762c",
	a: "#4a3c3a",
	b: "#665248",
	c: "#3c3032",
	d: "#241c22",
	e: "#524240",
	f: "#80685a",
	p: "#9c7a54",
	q: "#745640",
	r: "#5a4236",
	A: "#d8a486",
	B: "#b47c64",
	C: "#94604e",
	D: "#704640",
	E: "#4a2e30",
	G: "#a87460",
	H: "#80544a",
	I: "#5e3e3c",
	J: "#402a2e",
	T: "#e4bc84",
	U: "#a87c50",
	V: "#745038",
	X: "#1c1418",
	Y: "#33242a",
	Z: "#120c12",
	i: "#e8f0f8",
	N: "#a8a8bc",
	K: "#686478",
	y: "#e8b848",
};

/** The look of the mine. */
export const MINE_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#291425", strength: 0.95 },
			vein: {
				reach: [
					[22, 1],
					[29, 0.7],
					[36, 0.4],
					[43, 0.18],
				],
				tint: "#ffb84c",
				rings: [
					[9, 0.24],
					[18, 0.14],
					[30, 0.07],
				],
				pace: 0.1,
			},
			floor: null,
		},
	}),
};
