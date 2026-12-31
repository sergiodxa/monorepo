/**
 * The lair of the dragons: columns of dark stone that cooled standing, scored by claws, with coins heaped at the foot of
 * the walls and between the slabs, and gold running through the rock.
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

/** The width of a column of stone, in pixels; four of them fill a tile. */
const COLUMN = 8;

/** Where each column is broken across, in pixels from the top, one row for each of the four. */
const JOINTS = [
	[13, 41],
	[24, 52],
	[9, 35],
	[19, 47],
] as const;

/** A column of stone lit from the left, broken across at its joints. */
function stoneAt(x: number, y: number): string {
	let index = Math.floor(x / COLUMN) % JOINTS.length;
	let across = x % COLUMN;
	if (across === COLUMN - 1) return "0";
	for (let joint of JOINTS[index]!) {
		let down = y - joint - (across > 3 ? 1 : 0);
		if (down === 0) return "0";
		if (down === 1) return across < 5 ? "A" : "B";
	}
	if (across === 0) return "A";
	return band(
		across,
		[
			[3.5, "B"],
			[5.5, "C"],
		],
		"D",
	);
}

/** A heap of coins: each one a bright edge over a dark one, laid as the scales of a fish. */
function coinAt(x: number, y: number): string {
	let row = Math.floor(y / 3);
	let across = (x + (row % 2) * 3) % 6;
	let down = y % 3;
	if (across === 5) return "u";
	if (down === 0) return grain(Math.floor((x + (row % 2) * 3) / 6), row, 71) > 0.72 ? "g" : "h";
	return down === 1 ? "h" : "u";
}

/** How high the coins are at the foot of the far wall, by the place along it. */
function heapAt(x: number): number {
	return 5 + Math.round(Math.sin((x / TILE) * Math.PI * 2 + 0.6) * 2 + 1);
}

/** The far wall: columns with uneven tops, and coins at their foot; claws went over some of them. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let top = [3, 6, 2, 5][Math.floor(x / COLUMN)]!;
		if (y === 0 || y === 63) return "0";
		if (y < top) return "X";
		if (y === top) return "0";
		if (y < top + 3) return x % COLUMN === COLUMN - 1 ? "0" : "T";
		let up = 63 - y;
		if (up < heapAt(x)) return coinAt(x, y);
		if (up === heapAt(x)) return "0";
		let claw = Math.round(x + (y - 16) * 0.3 - 9);
		if (salt > 1 && y > 16 && y < 42 && claw >= 0 && claw < 15 && claw % 5 < 2) {
			return claw % 5 === 0 ? "0" : "A";
		}
		return stoneAt(x, y);
	});
}

/** A hollow between the columns with an egg in it, on a nest of coins. */
function drawNest(): Sketch {
	return drawFace()
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 12, (y - 42) / 19);
			if (far > 1.1 || y > 57) return null;
			return far > 1 ? "0" : "Z";
		})
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 7, (y - 43) / (y < 43 ? 12 : 8));
			if (far > 1.14) return null;
			if (far > 1) return "0";
			if (grain(x >> 1, y >> 1, 73) > 0.84) return "q";
			return x + y < 55 ? "P" : band(x, [[18.5, "r"]], "p");
		})
		.each((x, y) => {
			let brim = 50 + Math.round(Math.abs(x - 15.5) * -0.12);
			if (y < brim || y > 58 || x < 4 || x > 27) return null;
			return y === brim ? "0" : coinAt(x, y);
		});
}

/** A shield hung by whoever came for the gold, split by a claw. */
function drawShield(): Sketch {
	return drawFace(1).stamp(
		[
			".0000000000.",
			"0MMMMnMMMMM0",
			"0MrrrnrrrrN0",
			"0MrrrrnrrrN0",
			"0MrrPPnPrrN0",
			"0MrrPPPnrrN0",
			"0NrrPPPnrrN0",
			".0NrrrrrnN0.",
			".0NrrrrrNn0.",
			"..0NrrrN00..",
			"...0NNN0....",
			"....000.....",
		],
		10,
		18,
	);
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 3) return "T";
		if (distance === 3) return "0";
		let row = along % COLUMN;
		if (row === COLUMN - 1) return "0";
		if (distance > 13) return "D";
		return band(
			row,
			[
				[0.5, "B"],
				[4.5, "C"],
			],
			"D",
		);
	},
	trim: (distance, along) => {
		if (distance === 0 || distance === 8) return "0";
		if (distance > 8) return null;
		if (along % COLUMN === COLUMN - 1) return "0";
		return distance < 4 ? "T" : "C";
	},
	dimmed: { T: "B", A: "C", B: "D", C: "E", D: "E", g: "h", h: "u", u: "u" },
	jamb: (across, y) => {
		if (across > 8) return null;
		if (across === 8 || y < 1) return "0";
		return band(
			across,
			[
				[1.5, "A"],
				[4.5, "B"],
				[6.5, "C"],
			],
			"D",
		);
	},
	beyond: "X",
};

/** The floor: slabs of cooled stone with a scorched middle. */
function drawStone(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if ((sides.includes("u") && y === 0) || (sides.includes("l") && x === 0)) return "d";
			let burned = drift(x, y, salt);
			if (burned > 0.68) return "c";
			if (burned < 0.26) return "e";
			return tone === 1 ? "b" : "a";
		})
		.tile();
}

/** The way through a door, worn smooth by a belly that drags. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let wave = ((isTurned ? x : y) + Math.round(Math.abs((isTurned ? y : x) - 16) * 0.25)) % 11;
			if (wave === 0) return "d";
			return wave === 1 ? "e" : "a";
		})
		.tile();
}

/** Gold in the rock, in threads that part and join. */
function drawVein(lines: ReadonlyArray<readonly [x: number, y: number, lean: number]>): Grid {
	return new Sketch()
		.each((x, y) => {
			for (let [left, top, lean] of lines) {
				let along = y - top;
				if (along < 0 || along > 13) continue;
				let bend = Math.round(left + along * lean + Math.sin(along * 0.9));
				if (x === bend) return "1";
				if (x === bend + 1) return "2";
				if (x === bend - 1 || x === bend + 2) return "3";
			}
			return null;
		})
		.tile();
}

/** Three columns of stone standing together, the one in front lower, with coins around them. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let columns = [
			[10, 22, 24],
			[3, 12, 14],
			[19, 28, 9],
		] as const;
		let foot = 60 - Math.round(((x - 15.5) / 15) ** 2 * 5);
		if (y > foot || x < 1 || x > 30) return null;
		if (y === foot) return "0";
		if (y > 51 + Math.round(Math.abs(x - 15.5) * 0.3)) return coinAt(x, y);
		for (let [left, right, top] of columns) {
			if (x < left || x > right || y < top) continue;
			if (x === left || x === right || y === top || y === top + 5) return "0";
			if (y < top + 5) return "T";
			let across = (x - left) / (right - left);
			return band(
				across,
				[
					[0.2, "A"],
					[0.5, "B"],
					[0.75, "C"],
				],
				"D",
			);
		}
		return null;
	});
}

/** The dark past the walls, with the tops of some columns. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			let edge = (y + ((x >> 3) % 3) * 7 + index * 9) % 32;
			return edge === 0 && grain(x >> 3, y >> 4, index + 9) > 0.45 ? "Y" : "X";
		})
		.tile();
}

/** A crack in the floor through which something breathes. */
function drawVent(): Grid {
	return new Sketch()
		.each((x, y) => {
			let bend = 16 + Math.round(Math.sin(x * 0.45) * 2.4);
			let half = 4.6 - Math.abs(x - 15.5) * 0.36;
			if (half <= 0) return null;
			let far = Math.abs(y - bend);
			if (far <= half - 1) return "Z";
			if (far <= half) return "0";
			return far <= half + 1.4 ? "e" : null;
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let coin: Grid = [".gg.", "ghhu", "ghhu", ".uu."];
	let flat: Grid = [".ghh.", "hhhhu", ".uuu."];
	let gem: Grid = [".P.", "PrP", "rrp", ".p."];
	let scale: Grid = ["rr.", "rrp", "pp.", ".p."];
	return {
		...nameSlabs(drawStone),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[coin, 5, 6],
				[flat, 10, 9],
			]),
			drawScatter([
				[flat, 18, 19],
				[coin, 13, 23],
				[flat, 21, 24],
			]),
			drawScatter([
				[coin, 6, 25],
				[gem, 22, 23],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[scale, 7, 9],
				[coin, 21, 17],
			]),
			drawScatter([
				[flat, 19, 21],
				[coin, 23, 24],
			]),
			drawScatter([
				[coin, 9, 11],
				[scale, 17, 24],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawShield()),
		...halves("niche", drawNest()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawVein([
			[9, 9, 0.5],
			[17, 6, -0.2],
		]),
		"vein-1": drawVein([[20, 8, -0.6]]),
		"vein-2": drawVein([[13, 10, 0.3]]),
		...halves("pillar", drawPillar()),
		vent: drawVent(),
	};
}

/** Its colors: stone between brown and violet, and gold. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fff4b0",
	2: "#ffc040",
	3: "#8c4c28",
	a: "#40343c",
	b: "#46383f",
	c: "#382d36",
	d: "#241c26",
	e: "#4e4046",
	f: "#5e4e50",
	A: "#a08c8c",
	B: "#7c686c",
	C: "#5c4c56",
	D: "#443844",
	E: "#342a36",
	T: "#b8a49c",
	g: "#fff0a0",
	h: "#ecb440",
	u: "#985c28",
	M: "#d0c8c8",
	N: "#8c8490",
	n: "#2c2430",
	P: "#f8b890",
	r: "#a83c40",
	p: "#742838",
	q: "#d87858",
	X: "#120e14",
	Y: "#2c222c",
	Z: "#0c080c",
};

/** The look of the lair of the dragons. */
export const DRAGONS_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#25132b", strength: 0.94 },
			vein: {
				reach: [
					[20, 1],
					[27, 0.7],
					[34, 0.4],
					[41, 0.18],
				],
				tint: "#ffb040",
				rings: [
					[9, 0.22],
					[18, 0.13],
					[28, 0.06],
				],
				pace: 0.2,
			},
			floor: null,
		},
	}),
};
