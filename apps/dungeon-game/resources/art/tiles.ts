/**
 * The tilesheet every room is built from: 32 by 32 grids of palette keys for floors, walls with all
 * their edges and corners, doorways and pillars. Palettes give the same drawings another look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "./sprite";

import { band, grain, Sketch, TILE } from "./sketch";
import { flip } from "./sprite";

/** The tiles of a place by name. */
export type TileSet = Readonly<Record<string, Grid>>;

/** How wide the face of a side wall is, from the floor to its trim. */
const SIDE_FACE = 18;

/** How dark keys stand in for the lit ones on the wall nearest the viewer, whose face is in shadow. */
const DIMMED: Palette = { G: "H", H: "I", I: "J" };

/** The two tiles of something a wall high. */
function pair(name: string, sketch: Sketch): Record<string, Grid> {
	return { [`${name}-upper`]: sketch.tile(0), [`${name}-lower`]: sketch.tile(1) };
}

/** The shapes of a slab, by the sides where it ends: whole, halves, and quarters of a large one. */
const SLABS = {
	single: "nesw",
	"wide-w": "nsw",
	"wide-e": "nse",
	"tall-n": "new",
	"tall-s": "sew",
	"large-nw": "nw",
	"large-ne": "ne",
	"large-sw": "sw",
	"large-se": "se",
} as const;

/** Part of a slab: a lit bevel where it begins, a worn one where it ends, and grain in between. */
function drawSlab(sides: string, tone: number): string[] {
	let [north, east, south, west] = ["n", "e", "s", "w"].map((side) => sides.includes(side));
	let [base, patch] = tone === 0 ? ["a", "e"] : ["e", "a"];
	let salt = tone + sides.length * 3 + sides.charCodeAt(0);
	let sketch = new Sketch().each((x, y) => {
		let chance = grain(x, y, salt);
		if (chance > 0.992) return "b";
		if (chance < 0.014) return "c";
		return grain(x >> 2, y >> 1, salt + 9) > 0.9 ? patch : base;
	});
	if (south) {
		sketch.fill(0, 28, TILE, 1, base).fill(0, 29, TILE, 1, "c").fill(0, 30, TILE, 2, "d");
	}
	if (east) sketch.fill(29, 0, 1, TILE, "c").fill(30, 0, 2, TILE, "d");
	if (north) sketch.fill(0, 0, TILE, 1, "f").fill(0, 1, TILE, 1, "b");
	if (west) sketch.fill(0, 0, 1, TILE, "f").fill(1, 0, 1, TILE, "b");
	if (south) sketch.fill(0, 30, TILE, 2, "d");
	if (east) sketch.fill(30, 0, 2, TILE, "d");
	if (north && west) sketch.fill(0, 0, 2, 1, "d").fill(0, 1, 1, 1, "d").fill(1, 1, 1, 1, "f");
	if (north && east) sketch.fill(28, 0, 2, 1, "c").fill(29, 0, 1, 2, "d");
	if (south && west) sketch.fill(0, 28, 1, 2, "d").fill(1, 29, 1, 1, "d");
	if (south && east) sketch.fill(28, 29, 2, 1, "d").fill(29, 28, 1, 2, "d");
	return sketch.tile();
}

/** A crack as a line of steps from a point: dark at its bottom, lit on its lower lip. */
function drawCrack(
	x: number,
	y: number,
	path: string,
	branch?: readonly [at: number, path: string],
): string[] {
	let sketch = new Sketch();
	let walk = (left: number, top: number, steps: string, from = 0): void => {
		let [column, row] = [left, top];
		Array.from(steps).forEach((step, index) => {
			let isEnd = index > steps.length - 4;
			sketch.fill(column + 1, row + 1, 1, 1, "b");
			sketch.fill(column, row, !isEnd && (index + from) % 5 < 2 ? 2 : 1, 1, "d");
			if (branch !== undefined && from === 0 && index === branch[0])
				walk(column, row, branch[1], 1);
			if ("r93".includes(step)) column += 1;
			if ("l1".includes(step)) column -= 1;
			row += step === "r" || step === "l" ? 0 : 1;
		});
	};
	walk(x, y, path);
	return sketch.tile();
}

/** Moss growing in a patch: a dark rim, a body, and lit tufts that lean to the light. */
function drawMoss(
	blobs: ReadonlyArray<readonly [x: number, y: number, rx: number, ry: number]>,
	salt: number,
): string[] {
	let inside = (x: number, y: number, slack = 0) =>
		blobs.some(([cx, cy, rx, ry]) => {
			let reach = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
			return reach + (grain(x, y, salt) - 0.5) * 0.7 + slack < 1;
		});
	return new Sketch()
		.each((x, y) => {
			if (!inside(x, y)) return null;
			if (!inside(x, y + 1) || !inside(x + 1, y)) return "M";
			let tuft = grain(x >> 1, y, salt + 4);
			if (tuft > 0.68 && inside(x, y, 0.25)) return "n";
			return tuft < 0.2 ? "M" : "m";
		})
		.tile();
}

/** Pebbles broken off a slab, each lit on top and with its own shadow. */
function drawChips(
	places: ReadonlyArray<readonly [x: number, y: number, size: 1 | 2 | 3]>,
): string[] {
	let sketch = new Sketch();
	for (let [x, y, size] of places) {
		if (size === 1) sketch.stamp(["f", "d"], x, y);
		if (size === 2) sketch.stamp(["fb.", "bcd", ".dd"], x, y);
		if (size === 3) sketch.stamp([".ff..", "fbbc.", "bbccd", ".cddd"], x, y);
	}
	return sketch.tile();
}

/** What time leaves on a floor, drawn over any slab. */
const FLOOR_DECALS: TileSet = {
	"crack-0": drawCrack(8, 5, "33r3223r332r3322333", [8, "1122l12"]),
	"crack-1": drawCrack(24, 6, "11l1221ll11221l12", [6, "3322r3"]),
	"crack-2": drawCrack(3, 2, "3r332r3r3322r", [5, "221122"]),
	"crack-3": drawCrack(16, 1, "2212233221122332212", [9, "r3r3322"]),
	"moss-0": drawMoss(
		[
			[2, 2, 9, 5],
			[3, 8, 4, 5],
			[13, 1, 5, 2.4],
		],
		1,
	),
	"moss-1": drawMoss(
		[
			[17, 20, 6, 3.4],
			[23, 22, 4, 2.6],
			[11, 23, 2.4, 1.6],
		],
		2,
	),
	"moss-2": drawMoss(
		[
			[4, 31, 5, 4.4],
			[12, 31, 4, 2.2],
			[20, 31, 5, 3.6],
			[26, 31.5, 3, 1.8],
		],
		3,
	),
	"chips-0": drawChips([
		[8, 10, 2],
		[18, 18, 3],
		[24, 16, 1],
	]),
	"chips-1": drawChips([
		[6, 20, 3],
		[22, 8, 2],
		[13, 24, 1],
	]),
	"chips-2": drawChips([
		[10, 8, 1],
		[20, 14, 1],
		[14, 22, 2],
		[23, 23, 1],
	]),
	"shade-n": new Sketch()
		.fill(0, 0, TILE, 4, "S")
		.fill(0, 4, TILE, 5, "s")
		.each((x, y) => (y === 9 && x % 2 === 0 ? "s" : null))
		.tile(),
	"shade-w": new Sketch()
		.fill(0, 0, 5, TILE, "s")
		.each((x, y) => (x === 5 && y % 2 === 0 ? "s" : null))
		.tile(),
	"shade-pillar": new Sketch()
		.fill(2, 0, 30, 4, "S")
		.fill(4, 4, 27, 3, "s")
		.fill(6, 7, 23, 1, "s")
		.tile(),
};

/** Two steps across a doorway, seen while walking up or down, or turned on their side. */
function drawStep(turned: boolean): string[] {
	let keys = "fbaaaaaaeeeeeccd";
	return new Sketch()
		.each((x, y) => {
			let across = turned ? x : y;
			let key = keys[across % 16]!;
			let chance = grain(x, y, 21);
			if (key !== "a" && key !== "e") return key;
			return band(
				chance,
				[
					[0.05, "c"],
					[0.97, key],
				],
				"b",
			);
		})
		.tile();
}

/** Bricks laid in rows of sixteen pixels: beveled, chipped at some corners, with grained faces. */
function brickAt(x: number, y: number, tones: Readonly<Record<string, string>> = {}): string {
	let course = Math.floor(y / 16);
	let shifted = x + (course % 2) * 16;
	let across = shifted % TILE;
	let down = y % 16;
	let salt = course * 7 + 3;
	let isChipped = grain(course, Math.floor(shifted / TILE), 5) > 0.4;
	if (down >= 14 || across >= 30) return down === 15 || across === 31 ? "E" : "0";
	if (isChipped && across + down > 39) return "E";
	if (down === 0 && (across === 0 || across === 29)) return "D";
	if (down === 0) return "A";
	if (down === 13 || across === 29) return "E";
	if (across === 0 || (down === 1 && across < 27)) return "B";
	if (down === 12 || across === 28) return "D";
	let base = tones[course] ?? "C";
	let chance = grain(x, y, salt);
	if (chance > 0.985) return "B";
	if (chance < 0.028) return "D";
	return grain(x >> 2, y >> 1, salt) > 0.88 && base === "C" ? "D" : base;
}

/** The face of the far wall, two tiles high: the shadow of its trim, three courses and a plinth. */
function drawFace(tones: Readonly<Record<string, string>> = {}): Sketch {
	let plinth = "0EATBBBBCCCDDE00";
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 48) return brickAt(x, y, tones);
			let key = plinth[y - 48]!;
			if (y > 50 && y < 62 && x === 31) return "E";
			if (y > 50 && y < 61 && x === 0) return "A";
			return key === "B" && grain(x, y, 8) < 0.07 ? "C" : key;
		})
		.fill(0, 0, TILE, 3, "0")
		.fill(0, 3, TILE, 2, "E")
		.fill(0, 5, TILE, 1, "D");
}

/** A face with a buttress that stands out of it. */
function drawPost(): Sketch {
	let shaft = "0AABBBCCCCCCCCCCCDDDE0";
	let block = (sketch: Sketch, top: number, height: number) =>
		sketch
			.fill(2, top, 28, height, "0")
			.fill(3, top + 1, 26, height - 2, "B")
			.fill(3, top + 1, 26, 1, "T")
			.fill(3, top + 2, 1, height - 4, "A")
			.fill(4, top + 4, 24, height - 6, "C")
			.fill(26, top + 2, 3, height - 3, "D")
			.fill(3, top + height - 2, 26, 1, "D");
	let sketch = drawFace().each((x, y) => {
		let key = shaft[x - 5];
		if (key === undefined || key !== "C") return key ?? null;
		let chance = grain(x, y, 31);
		return band(
			chance,
			[
				[0.06, "D"],
				[0.95, "C"],
			],
			"B",
		);
	});
	for (let y of [31, 46]) sketch.fill(6, y, 20, 1, "0").fill(6, y + 1, 18, 1, "A");
	sketch.fill(6, 17, 20, 3, "E");
	block(sketch, 4, 13);
	return block(sketch, 48, 16);
}

/** An arched niche with a skull somebody left in it, between a ring of cut stones. */
function drawNiche(): Sketch {
	let skull = [
		"....00000....",
		"..00TTTAA00..",
		".0TTTTAAAAB0.",
		"0TTTAAAAAABB0",
		"0TAAAAAAAABB0",
		"0A000AA000BB0",
		"0A000AA000BC0",
		"0AA0AAAA0BBC0",
		".0AAA00ABBC0.",
		"..0AAAABBC0..",
		"..0A0A0B0C0..",
		"..0A0A0B0C0..",
		"...0000000...",
	];
	let edge = (y: number) => (y < 24 ? Math.sqrt(Math.max(0, 1 - ((24 - y) / 13) ** 2)) * 9 : 9);
	return drawFace()
		.each((x, y) => {
			let away = Math.abs(x - 15.5);
			if (y < 8 || y > 44) return null;
			let hole = edge(y);
			let ring = y < 25 ? Math.sqrt(Math.max(0, 1 - ((25 - y) / 17) ** 2)) * 13.5 : 13.5;
			if (y >= 41) {
				if (away > 14) return null;
				if (y === 41) return "T";
				if (y === 44) return "0";
				return x > 27 ? "D" : "B";
			}
			if (y > 11 && away < hole) {
				let isShade = y < 16 || x < 9;
				if (isShade) return "0";
				return grain(x, y, 3) > 0.9 ? "J" : "Z";
			}
			if (away >= ring + 1) return null;
			if (away >= ring || (y > 10 && away < hole + 1)) return "0";
			let turn = y < 25 ? Math.floor(Math.atan2(25 - y, x - 15.5) * 3.2) : Math.floor(y / 6);
			let next =
				y < 25 ? Math.floor(Math.atan2(24.2 - y, x - 14.6) * 3.2) : Math.floor((y + 1) / 6);
			if (turn !== next) return "E";
			let [outer, inner] = x < 15 ? ["T", "A"] : ["D", "C"];
			return away > ring - 2 ? outer! : inner!;
		})
		.stamp(skull, 9, 28);
}

/** The face of a side wall, by the distance from the floor and the place along the wall. */
function sideAt(distance: number, along: number): string {
	let joint = along % 16;
	if (distance > 6 && joint >= 14) return joint === 15 ? "J" : "0";
	if (distance > 6 && distance < 16 && joint === 0) return "G";
	let key = "00GGGIJHHHHHHHHIJ0"[distance]!;
	return key === "H" && grain(distance, along, 12) < 0.08 ? "I" : key;
}

/** The skirting board and the plaster of a side wall at home. */
function homeSideAt(distance: number): string {
	return "0TTUUUV0HHHHHHHHII"[distance]!;
}

/** What tells a stone wall from one of plaster and wood. */
interface Skin {
	face: () => Sketch;
	side: (distance: number, along: number) => string;
	/** The keys of the trim, from the room outward. */
	trim: string;
	/**
	 * What goes on around an end of the wall that is open to the south, from the floor: how much of its face,
	 * and how much of that its trim shares, so one band runs under both.
	 */
	skirting: Readonly<{ face: number; trim: number }>;
}

const STONE: Skin = {
	face: drawFace,
	side: sideAt,
	trim: "0TTUUUVV00",
	skirting: { face: 0, trim: 0 },
};

const TIMBER: Skin = {
	face: drawPlaster,
	side: homeSideAt,
	trim: "0TTUUVUUVV00",
	skirting: { face: 8, trim: 5 },
};

/** Plaster over a panel of boards, the far wall at home. */
function drawPlaster(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 3) return "0";
		if (y < 5) return "E";
		if (y < 6 || (y === 6 && x % 2 === 0)) return "D";
		if (y < 40) {
			let chance = grain(x >> 1, y, 14);
			return band(
				chance,
				[
					[0.007, "D"],
					[0.975, "C"],
					[0.994, "B"],
				],
				"A",
			);
		}
		if (y === 40 || y === 63) return "0";
		if (y < 47) return "TTUUV0"[y - 41]!;
		let across = x % 16;
		if (y > 59) return y === 60 ? "T" : "V";
		if (across === 15) return "0";
		if (across === 0) return "T";
		if (across === 14 || y === 47) return "V";
		let isGrain = grain(across >> 1, y >> 4, Math.floor(x / 16) + 2) < 0.2;
		return isGrain ? "V" : "U";
	});
}

/** Plaster with a beam of the house's frame showing. */
function drawBeam(): Sketch {
	let beam = "0TTUUUUUUUUUUVV0";
	return drawPlaster()
		.each((x, y) => {
			let key = beam[x - 8];
			if (key === undefined || y === 63) return null;
			if (y < 5 && key !== "0") return "V";
			let isGrain = key === "U" && grain(x, y >> 3, 6) < 0.24;
			return isGrain ? "V" : key;
		})
		.stamp([".VV.", "V00V", "V0VV", ".VV."], 14, 26)
		.stamp(["00", "TV"], 11, 10)
		.stamp(["00", "TV"], 19, 10);
}

/**
 * Where the far wall meets a side wall: the crease runs from the corner of the trim down to the
 * corner of the floor, so the room opens toward the viewer.
 */
function drawTurn(skin: Skin, east: boolean): Sketch {
	let face = skin.face();
	let edge = TILE - SIDE_FACE;
	return face.each((x, y) => {
		let across = east ? TILE - 1 - x : x;
		let crease = Math.floor(edge + (SIDE_FACE * y) / (TILE * 2));
		if (across < edge) return skin.trim[edge - 1 - across] ?? "X";
		if (across === crease) return "0";
		if (across < crease) return skin.side(Math.min(SIDE_FACE - 1, TILE - 1 - across), y);
		return across === crease + 1 && y > 6 && y < 48 ? "D" : null;
	});
}

/** The frame of a doorway in the far wall, on the side it opens to. */
function drawJamb(skin: Skin, east: boolean): Sketch {
	let column = (across: number, y: number) => {
		let isWide = (y > 2 && y < 15) || y > 48;
		if (across > (isWide ? 15 : 13)) return null;
		if (y === 2 || y === 15 || y === 48 || y === 63) return "0";
		if (isWide && across > 0 && across < 15) {
			if (y === 3 || y === 49) return "T";
			if (y === 14 || y === 62) return "V";
		}
		if (!isWide && y % 16 === 0) return across === 0 || across === 13 ? "0" : "V";
		if (!isWide && (y === 16 || y === 17)) return across === 0 || across === 13 ? "0" : "V";
		return (isWide ? "0TTTTUUUUUUUVVV0" : "0TTTUUUUUUVVV0")[across]!;
	};
	return skin.face().each((x, y) => column(east ? TILE - 1 - x : x, y));
}

/** How far a side opens: closed, onto the top of a wall or a doorway, or onto the room's floor. */
export type Opening = 0 | 1 | 2;

/** One side or corner of a wall tile: how far a pixel is from the open, and how deep the face is. */
interface Rim {
	across: number;
	down: number;
	/** The depth of the face each way; a doorway has none, only the trim. */
	depth: readonly [across: number, down: number];
	dim: boolean;
}

/** The top of a wall from its open sides: the face nearest the floor, its trim, and stone past it. */
function drawWall(skin: Skin, rimsOf: (x: number, y: number) => Rim[]): string[] {
	return new Sketch()
		.each((x, y) => {
			let trim = Infinity;
			let face: { distance: number; along: number; dim: boolean } | null = null;
			let end = Infinity;
			for (let { across, depth, dim, down } of rimsOf(x, y)) {
				if (across < 0 && depth[1] === 0) end = down;
				let past = Math.max(across - depth[0], down - depth[1]);
				trim = Math.min(trim, past);
				let distance = Math.max(across, down);
				if (past >= 0 || (face !== null && face.distance <= distance)) continue;
				let isSide = across >= down;
				face = { distance, along: isSide ? y : x, dim: dim && !isSide };
			}
			if (face === null) return skin.trim[end < skin.skirting.trim ? end : trim] ?? "X";
			if (end < Math.min(skin.skirting.face, face.distance)) return skin.side(end, x);
			let key = skin.side(face.distance, face.along);
			return face.dim ? (DIMMED[key] ?? key) : key;
		})
		.tile();
}

/** The name of a wall by its open sides, clockwise from the north. */
export function wallName(sides: readonly [Opening, Opening, Opening, Opening]): string {
	return `wall-${sides.join("")}`;
}

/** The name of a corner of the room by the diagonals it opens to. */
export function cornerName(
	corners: readonly [ne: boolean, nw: boolean, se: boolean, sw: boolean],
): string {
	return `corner-${corners.map(Number).join("")}`;
}

/** Every edge and corner a wall can show, so any room finds its tile. */
function drawWalls(skin: Skin): Record<string, Grid> {
	let walls: Record<string, Grid> = {};
	let last = TILE - 1;
	let depthOf = (opening: Opening) => (opening === 2 ? SIDE_FACE : 0);
	let openings: Opening[] = [0, 1, 2];
	for (let north of openings) {
		for (let east of openings) {
			for (let south of [0, 1] as const) {
				for (let west of openings) {
					let sides = [north, east, south, west] as const;
					if (sides.every((side) => side === 0)) continue;
					walls[wallName(sides)] = drawWall(skin, (x, y) => {
						let rims: Rim[] = [];
						if (north) rims.push({ across: -1, down: y, depth: [0, depthOf(north)], dim: true });
						if (east)
							rims.push({ across: last - x, down: -1, depth: [depthOf(east), 0], dim: false });
						if (south) rims.push({ across: -1, down: last - y, depth: [0, 0], dim: false });
						if (west) rims.push({ across: x, down: -1, depth: [depthOf(west), 0], dim: false });
						return rims;
					});
				}
			}
		}
	}
	for (let mask = 1; mask < 16; mask++) {
		let corners = [8, 4, 2, 1].map((bit) => (mask & bit) > 0) as [
			boolean,
			boolean,
			boolean,
			boolean,
		];
		walls[cornerName(corners)] = drawWall(skin, (x, y) => {
			let [ne, nw, se, sw] = corners;
			let rims: Rim[] = [];
			let far = [SIDE_FACE, SIDE_FACE] as const;
			let near = [SIDE_FACE, 0] as const;
			if (ne) rims.push({ across: last - x, down: y, depth: far, dim: true });
			if (nw) rims.push({ across: x, down: y, depth: far, dim: true });
			if (se) rims.push({ across: last - x, down: last - y, depth: near, dim: false });
			if (sw) rims.push({ across: x, down: last - y, depth: near, dim: false });
			return rims;
		});
	}
	return walls;
}

/**
 * A column a tile and a half high, a square of stone at its head and at its foot. The upper tile holds
 * what stands taller than its place, so a figure passes behind it.
 */
function drawPillar(): Sketch {
	let shaft = "0AAABBCCCCCCCDDDE0";
	let slab = (sketch: Sketch, top: number, height: number, rise: number) =>
		sketch
			.fill(1, top, 30, height, "0")
			.fill(0, top + 1, TILE, height - 2, "0")
			.fill(1, top + 1, 30, rise, "B")
			.fill(1, top + 1, 30, 1, "T")
			.fill(1, top + 1, 1, rise, "T")
			.fill(1, top + 1 + rise, 30, 1, "T")
			.fill(1, top + 2 + rise, 30, height - 3 - rise, "C")
			.fill(1, top + 2 + rise, 3, height - 3 - rise, "A")
			.fill(26, top + 2 + rise, 5, height - 3 - rise, "D")
			.fill(1, top + height - 2, 30, 1, "E");
	let sketch = new Sketch(TILE * 2).each((x, y) => {
		if (y < 28 || y > 53) return null;
		let key = shaft[x - 7];
		if (key !== "C" && key !== "B") return key ?? null;
		return grain(x, y, 17) < 0.06 ? "D" : key;
	});
	sketch.fill(8, 28, 16, 4, "E").fill(8, 32, 16, 1, "D");
	sketch.fill(8, 42, 16, 1, "0").fill(8, 43, 14, 1, "A");
	slab(sketch, 6, 24, 13);
	sketch.fill(7, 10, 18, 7, "D").fill(8, 11, 17, 6, "C").fill(8, 16, 17, 1, "B");
	sketch.each((x, y) => {
		let isTop = y > 7 && y < 19 && x > 1 && x < 30;
		return isTop && grain(x, y, 23) < 0.05 ? "C" : null;
	});
	return slab(sketch, 51, 13, 3);
}

/** The stone past the walls, which goes on to the edges of the window. */
const CAPS: TileSet = {
	"cap-0": new Sketch().each((x, y) => (grain(x, y, 40) > 0.994 ? "Y" : "X")).tile(),
	"cap-1": new Sketch()
		.fill(0, 0, TILE, TILE, "X")
		.stamp(["..YYYYYY....", ".Y......YY..", "ZZZ.....ZZZZ", "...ZZZZZ...."], 5, 8)
		.stamp([".YYY.", "ZZZZZ"], 21, 22)
		.tile(),
	"cap-2": new Sketch()
		.fill(0, 0, TILE, TILE, "X")
		.stamp([".....YYYY", "..YYY....", ".YZZZZZZZ", "ZZ......."], 11, 18)
		.stamp(["YY.", "ZZZ"], 6, 6)
		.tile(),
	"cap-3": new Sketch()
		.fill(0, 0, TILE, TILE, "X")
		.stamp(["Z......", "YZ.....", ".YZZ...", "...YZ..", "....YZ.", "....YZ.", ".....YZ"], 8, 11)
		.stamp(["YYY.", ".ZZZ"], 20, 6)
		.tile(),
};

/** A cluster of crystal: shards with a lit side, a shaded one and a white edge where they meet. */
function drawVein(
	shards: ReadonlyArray<
		readonly [x: number, foot: number, height: number, width: number, lean: number]
	>,
): string[] {
	let sketch = new Sketch();
	for (let [x, foot, height, width, lean] of shards) {
		for (let up = -1; up <= height; up++) {
			let taper = Math.min(1, (height - up) / (width * 1.1));
			let half = Math.max(0.5, (width / 2) * taper);
			let middle = x + lean * (up / height);
			let [from, to] = [Math.round(middle - half), Math.round(middle + half)];
			sketch.fill(from - 1, foot - up, to - from + 2, 1, "0");
			if (up < 0 || up === height) continue;
			let ridge = Math.round(middle - half * 0.2);
			for (let at = from; at < to; at++) {
				let key = band(
					at,
					[
						[ridge, "2"],
						[ridge + 1, "1"],
					],
					"3",
				);
				sketch.fill(at, foot - up, 1, 1, up > height - 4 && key === "2" ? "1" : key);
			}
		}
	}
	return sketch.tile();
}

/** Crystal growing out of the bricks, drawn over a face. */
export const VEINS: TileSet = {
	"vein-0": drawVein([
		[12, 24, 9, 4, -3],
		[22, 24, 11, 5, 4],
		[16, 25, 17, 6, 0],
	]),
	"vein-1": drawVein([
		[20, 25, 13, 5, 2],
		[9, 25, 8, 4, -2],
		[14, 26, 10, 5, -1],
		[25, 26, 6, 3, 2],
	]),
	"vein-2": drawVein([
		[17, 21, 14, 5, 1],
		[22, 21, 8, 4, 3],
		[7, 27, 7, 4, -1],
		[11, 27, 5, 3, 1],
	]),
};

/** The marks of a floor, each one also mirrored so a room rarely repeats one. */
const MARKS = Object.entries(FLOOR_DECALS).filter(([name]) => !name.startsWith("shade"));

/** The marks turned around, numbered after the ones they mirror. */
function mirrorMarks(): Record<string, Grid> {
	return Object.fromEntries(
		MARKS.map(([name, grid]) => {
			let [kind, index] = name.split("-") as ["crack" | "moss" | "chips", string];
			return [`${kind}-${Number(index) + VARIANTS[kind] / 2}`, flip(grid)];
		}),
	);
}

/** How many variants a wall face, a cap and each decal come in. */
export const VARIANTS = { face: 4, cap: 4, crack: 8, moss: 6, chips: 6, vein: 3 } as const;

/** The dungeon's tiles. */
export const DUNGEON_TILES: TileSet = {
	...Object.fromEntries(
		Object.entries(SLABS).flatMap(([name, sides]) => [
			[`slab-${name}-0`, drawSlab(sides, 0)],
			[`slab-${name}-1`, drawSlab(sides, 1)],
		]),
	),
	"step-v": drawStep(false),
	"step-h": drawStep(true),
	...FLOOR_DECALS,
	...mirrorMarks(),
	...pair("face-0", drawFace()),
	...pair("face-1", drawFace({ 0: "B" }).stamp(["DE...", "BDE..", "..DEE", "...BD"], 9, 37)),
	...pair(
		"face-2",
		drawFace({ 2: "D" }).stamp(["0...", "E0..", "BE0.", ".E0.", "..E0", "..B0", "...0"], 19, 17),
	),
	...pair(
		"face-3",
		drawFace().stamp(
			[
				"..nn.m.nm.",
				"nnmmmmmmmm",
				"mnmmMmmMmM",
				".mmM.mM.M.",
				".mM..mM...",
				"..m...M...",
				"..M.......",
			],
			4,
			48,
		),
	),
	...pair("post", drawPost()),
	...pair("niche", drawNiche()),
	...pair("turn-w", drawTurn(STONE, false)),
	...pair("turn-e", drawTurn(STONE, true)),
	...pair("jamb-w", drawJamb(STONE, false)),
	...pair("jamb-e", drawJamb(STONE, true)),
	...drawWalls(STONE),
	...pair("pillar", drawPillar()),
	...CAPS,
	...VEINS,
};

/** Two boards of a wooden floor with their grain, then whatever tells one tile from another. */
function drawPlanks(
	salt: number,
	marks: (sketch: Sketch) => Sketch = (sketch) => sketch,
): string[] {
	let sketch = new Sketch().each((x, y) => {
		let board = y >> 4;
		let down = y % 16;
		if (down === 0) return "f";
		if (down === 1) return "b";
		if (down > 13) return "d";
		if (down === 13) return "c";
		let base = board === 0 ? "a" : "e";
		let streak = grain(x >> 3, y, salt);
		if (streak < 0.16) return grain(x, y, salt + 1) < 0.8 ? "c" : base;
		return streak > 0.94 ? "b" : base;
	});
	return marks(sketch).tile();
}

/** The end of a board against the next one, with the nails that hold both. */
function drawJoint(sketch: Sketch, top: number): Sketch {
	return sketch
		.fill(14, top, 1, 14, "c")
		.fill(15, top, 1, 14, "d")
		.fill(16, top, 1, 13, "f")
		.stamp(["d", "b"], 11, top + 4)
		.stamp(["d", "b"], 11, top + 9)
		.stamp(["d", "b"], 20, top + 4)
		.stamp(["d", "b"], 20, top + 9);
}

const KNOT: Grid = ["..cccc..", ".cbaabc.", "cbaddabc", "cbadddbc", ".cbaabc.", "..cccc.."];

/** The home's tiles. */
export const HOME_TILES: TileSet = {
	"planks-0": drawPlanks(1),
	"planks-1": drawPlanks(2, (sketch) => sketch.stamp(KNOT, 10, 4)),
	"planks-2": drawPlanks(3, (sketch) => sketch.stamp(KNOT, 17, 20)),
	"planks-top": drawPlanks(4, (sketch) => drawJoint(sketch, 0)),
	"planks-bottom": drawPlanks(5, (sketch) => drawJoint(sketch, 16)),
	"shade-n": FLOOR_DECALS["shade-n"]!,
	"shade-w": FLOOR_DECALS["shade-w"]!,
	...pair("face-0", drawPlaster()),
	...pair("post", drawBeam()),
	...pair("turn-w", drawTurn(TIMBER, false)),
	...pair("turn-e", drawTurn(TIMBER, true)),
	...pair("jamb-w", drawJamb(TIMBER, false)),
	...pair("jamb-e", drawJamb(TIMBER, true)),
	...drawWalls(TIMBER),
	...CAPS,
};

/** The colors no place changes: outlines, shadows and crystal. */
const COMMON: Palette = {
	0: "#14111d",
	s: "#0a081844",
	S: "#0a08187a",
	1: "#effeff",
	2: "#7de8ff",
	3: "#4a8df0",
};

/** The dungeon's colors, one set for each three floors: blue slate, green ruins and red clay. */
export const DUNGEON_PALETTES: ReadonlyArray<Palette> = [
	{
		...COMMON,
		a: "#464c68",
		b: "#59617f",
		c: "#3b4059",
		d: "#2a2d41",
		e: "#40465f",
		f: "#717a9c",
		A: "#a19dc8",
		B: "#7d79a5",
		C: "#625e87",
		D: "#4a466a",
		E: "#312e49",
		G: "#716d97",
		H: "#544f77",
		I: "#3f3b5c",
		J: "#2b2841",
		T: "#cac6e8",
		U: "#8f8bba",
		V: "#5a5681",
		X: "#211e30",
		Y: "#2e2a42",
		Z: "#181522",
		m: "#54805a",
		n: "#83ac6c",
		M: "#38594a",
	},
	{
		...COMMON,
		a: "#47584f",
		b: "#5c7063",
		c: "#3b4a43",
		d: "#28342f",
		e: "#415148",
		f: "#7b9180",
		A: "#a9b892",
		B: "#849676",
		C: "#667960",
		D: "#4b5c4b",
		E: "#303d35",
		G: "#74876b",
		H: "#546653",
		I: "#3f4f42",
		J: "#2a3630",
		T: "#d6dbb0",
		U: "#9ba97f",
		V: "#5f6f55",
		X: "#1b2622",
		Y: "#28362f",
		Z: "#141c19",
		m: "#6f9a48",
		n: "#a3c65c",
		M: "#476b3a",
	},
	{
		...COMMON,
		a: "#5e4a4c",
		b: "#765d5b",
		c: "#4e3c41",
		d: "#372a31",
		e: "#564347",
		f: "#947670",
		A: "#d09a7c",
		B: "#a87262",
		C: "#875650",
		D: "#673f42",
		E: "#432a32",
		G: "#98665a",
		H: "#744a49",
		I: "#57373c",
		J: "#3a252d",
		T: "#f0c49a",
		U: "#ba8468",
		V: "#78504a",
		X: "#2a1c24",
		Y: "#3b2831",
		Z: "#1e141b",
		m: "#7b7a48",
		n: "#a9a45c",
		M: "#56563a",
	},
];

/** The home's colors: oak boards, cream plaster and a dark wooden frame. */
export const HOME_PALETTE: Palette = {
	...COMMON,
	0: "#28182a",
	a: "#b27e4e",
	b: "#cc9a62",
	c: "#9c6a40",
	d: "#74482e",
	e: "#a87446",
	f: "#d8aa70",
	A: "#f8eed0",
	B: "#eee0ba",
	C: "#e2d2aa",
	D: "#c8b288",
	E: "#a08460",
	H: "#c4ae84",
	I: "#8e7252",
	J: "#745a40",
	G: "#d2be94",
	T: "#c88e58",
	U: "#96603a",
	V: "#6a4030",
	X: "#120e1c",
	Y: "#1a1526",
	Z: "#0d0a15",
};
