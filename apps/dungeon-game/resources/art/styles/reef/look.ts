/**
 * The nest of the Hydra: walls that coral has grown over until no stone shows, a floor of violet sand with bones and
 * shells of eggs in it, clutches of eggs that glow from inside, and pools of green poison.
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
import { joinKits } from "../../strata/kit";
import { drawTerrain } from "../../strata/terrain";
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
import { DUNGEON_TILES } from "../../tiles";

/** The knobs of a wall of coral on one tile: the middle of each, and how large it is. */
const KNOBS = [
	[4, 5, 6],
	[15, 3, 6.6],
	[26, 6, 6.4],
	[9, 14, 6.6],
	[21, 14, 7],
	[31, 15, 6],
	[3, 23, 6.6],
	[14, 24, 6.4],
	[25, 24, 6.8],
] as const;

/** The key of a wall of coral: round knobs side by side, each lit from above and with pores of its own. */
function coralAt(x: number, y: number, salt: number): string {
	let best = { far: 9, across: 0, down: 0, index: 0 };
	for (let [index, [cx, cy, size]] of KNOBS.entries()) {
		for (let left of [-TILE, 0, TILE]) {
			for (let top of [-TILE, 0, TILE]) {
				let [across, down] = [(x - cx - left) / size, (y - cy - top) / size];
				let far = Math.hypot(across, down);
				if (far < best.far) best = { far, across, down, index };
			}
		}
	}
	let { across, down, far, index } = best;
	if (far > 1.02) return "0";
	if (far > 0.88) return down < -0.2 ? "D" : "E";
	let isEdge = x < 4 || x > 27;
	let pore = grain(x >> 1, y >> 1, index + 100 + (isEdge ? 0 : salt * 7));
	if (pore > 0.93) return "E";
	return band(
		across * 0.4 + down,
		[
			[-0.5, "A"],
			[-0.05, "B"],
			[0.5, "C"],
		],
		"D",
	);
}

/** The far wall: coral under a ledge of shells, with sand gathered at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 3 || y === 63) return "0";
		if (y < 11) {
			let across = (x % 8) - 3.5;
			let edge = Math.hypot(across, (y - 3) * 0.62);
			if (edge > 4.4) return "0";
			if (y === 3) return "W";
			return Math.abs(across) < 0.8 || Math.abs(across) > 2.8 ? "V" : "U";
		}
		let heap =
			60 - Math.round(Math.sin((x / TILE) * Math.PI * 2) * 1.6 + grain(x >> 2, 0, 101) * 2);
		if (y > heap) return y === heap + 1 ? "b" : "a";
		if (y === heap) return "0";
		return coralAt(x, y - 11, salt);
	});
}

/** Branches of living coral that grow out of the wall, thick at the foot and round at every tip. */
function drawBranches(sketch: Sketch, keys: string, salt: number): Sketch {
	let [light, body, dark] = keys as unknown as [string, string, string];
	let arms: Array<[x: number, y: number, toX: number, toY: number, thick: number]> = [
		[16, 60, 15, 34, 3.4],
		[15, 48, 6, 36, 2.6],
		[6, 37, 5, 27, 2.2],
		[15, 42, 25, 32, 2.6],
		[25, 33, 27, 22, 2.2],
		[15, 35, 12, 22, 2.4],
		[20, 37, 19, 25, 2],
	];
	let sway = grain(salt, 1, 102) * 2 - 1;
	return sketch.each((x, y) => {
		let best = 9;
		let side = 0;
		for (let [fromX, fromY, toX, toY, thick] of arms) {
			let [dx, dy] = [toX + sway - fromX, toY - fromY];
			let share = Math.min(
				1,
				Math.max(0, ((x - fromX) * dx + (y - fromY) * dy) / (dx * dx + dy * dy)),
			);
			let off = x - fromX - dx * share;
			let far = Math.hypot(off, y - fromY - dy * share) / thick;
			if (far < best) [best, side] = [far, off / thick];
		}
		if (best > 1.35) return null;
		if (best > 1) return "0";
		return band(
			side,
			[
				[-0.3, light],
				[0.45, body],
			],
			dark,
		);
	});
}

/** The rib of something enormous that stands against the wall, bent toward the room. */
function drawPost(): Sketch {
	return drawFace().each((x, y) => {
		if (y < 5 || y > 62) return null;
		let middle = 15.5 + Math.sin(((y - 5) / 57) * Math.PI) * 4;
		let half = 4 + ((y - 5) / 57) * 2.4 + (y > 55 ? (y - 55) * 0.6 : 0) + (y < 9 ? 2.4 : 0);
		let off = x - middle;
		if (Math.abs(off) > half + 1) return null;
		if (Math.abs(off) > half) return "0";
		if (y % 17 === 9 && off > 0) return "V";
		return band(
			off / half,
			[
				[-0.4, "W"],
				[0.35, "U"],
			],
			"V",
		);
	});
}

/** A hollow in the coral with an egg that already opened. */
function drawNiche(): Sketch {
	return drawFace()
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 12.5, (y - 38) / 15);
			if (far > 1.12) return null;
			if (far > 1) return "0";
			return y > 48 ? band(grain(x >> 1, y, 103), [[0.5, "a"]], "c") : "Z";
		})
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 7.4, (y - 43) / 9);
			let crack = 38 + Math.abs(((x + 1) % 6) - 3) * 1.6;
			if (far > 1.12 || y < crack - 1) return null;
			if (far > 1 || y < crack) return "0";
			return band(
				(x - 15.5) / 7.4 + (y - 43) / 20,
				[
					[-0.2, "W"],
					[0.4, "U"],
				],
				"V",
			);
		});
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		let bump = (along + 3) % 11;
		let deep = Math.hypot((distance - 8) / 9, (bump - 5) / 6);
		if (deep > 0.98) return "0";
		if (grain(distance >> 1, along >> 1, 104) > 0.94) return "J";
		return band(
			deep + distance * 0.02,
			[
				[0.5, "G"],
				[0.85, "H"],
			],
			"I",
		);
	},
	trim: (distance, along) => {
		if (distance < 0) return "0";
		let long = 7 + Math.round(Math.abs(Math.sin((along / 8) * Math.PI)) * 3);
		if (distance > long) return null;
		if (distance === 0 || distance === long) return "0";
		if (distance === 1) return "G";
		return along % 8 === 0 ? "J" : band(distance, [[4, "H"]], "I");
	},
	dimmed: { G: "H", H: "I", I: "J" },
	jamb: (across, y) => {
		if (y < 3) return null;
		let edge = 9 + Math.round(Math.sin((y / 63) * Math.PI) * -2) + (y < 9 || y > 57 ? 3 : 0);
		if (across > edge) return null;
		if (across === 0 || across === edge || y === 3 || y === 63) return "0";
		return band(
			across / edge,
			[
				[0.4, "W"],
				[0.7, "U"],
			],
			"V",
		);
	},
	beyond: "X",
};

/** The floor: sand in ripples, damp in places, with a stone or a piece of shell now and then. */
function drawSand(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			let ripple = (y + Math.round(Math.sin((x / TILE) * Math.PI * 2) * 2.4)) % 8;
			let chance = grain(x, y, salt + 105);
			if (chance > 0.988) return "f";
			if (chance < 0.015) return "d";
			let isInside = Math.min(lit, shaded) > 2;
			let damp = drift(x, y, salt);
			if (tone === 1 && isInside && damp > 0.62) return "c";
			if (ripple === 0) return damp > 0.42 ? "b" : "e";
			if (ripple === 1) return damp > 0.5 ? "e" : "a";
			return ripple === 5 && damp < 0.44 ? "c" : "a";
		})
		.tile();
}

/** The way through a door: ribs laid side by side over the sand. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 8;
			return "0WUUV0ca"[across]!;
		})
		.tile();
}

/** A clutch of eggs that glow, each by its center, with its half size. */
function drawEggs(pieces: ReadonlyArray<readonly [x: number, y: number, half: number]>): Grid {
	let sketch = new Sketch();
	for (let [cx, cy, half] of pieces) {
		sketch.each((x, y) => {
			let far = Math.hypot((x - cx) / half, (y - cy) / (half * 1.25));
			if (far > 1.24) return null;
			if (far > 1) return "0";
			let inside = Math.hypot((x - cx + half * 0.3) / half, (y - cy + half * 0.3) / (half * 1.2));
			if (grain(x >> 1, y >> 1, 106) > 0.86 && far > 0.4) return "3";
			return band(
				inside,
				[
					[0.42, "1"],
					[0.9, "2"],
				],
				"3",
			);
		});
	}
	return sketch.tile();
}

/** The plates of a pillar from its foot up: the height of each one's middle, and half of its width and of its depth. */
const PLATES = [
	[50, 13.4, 5.6],
	[36, 11.6, 5],
	[22, 13, 5.6],
	[9, 15.4, 7],
] as const;

/** A pillar: table coral that grew plate over plate up to the roof, on a thick stem buried in sand. */
function drawPillar(): Sketch {
	let sketch = new Sketch(TILE * 2).each((x, y) => {
		if (y < 10 || y > 61) return null;
		let half = y > 56 ? 9 + (y - 56) * 1.1 : 8.4;
		let off = Math.abs(x - 15.5);
		if (off > half) return null;
		if (off > half - 1.1 || y === 61) return "0";
		if (y > 57) return y === 58 ? "b" : "a";
		return x % 5 === 0
			? "E"
			: band(
					(x - 15.5) / half,
					[
						[-0.4, "B"],
						[0.3, "C"],
					],
					"D",
				);
	});
	for (let [middle, wide, deep] of PLATES)
		sketch.each((x, y) => {
			let across = (x - 15.5) / wide;
			let top = Math.hypot(across, (y - middle) / deep);
			let ragged =
				1 - grain(Math.floor((Math.atan2(y - middle, x - 15.5) + 4) * 5), middle, 108) * 0.1;
			if (top < ragged) {
				if (top > 0.9) return "O";
				if (top > 0.62 && top < 0.7) return "Q";
				return grain(x >> 1, y >> 1, 109) > 0.86 ? "O" : "P";
			}
			let below = Math.hypot(across, (y - middle - 4) / deep);
			if (y < middle || below > 1) return top < 1.1 ? "0" : null;
			return below > 0.84 ? "0" : "Q";
		});
	return sketch;
}

/** The dark past the walls, where some branches of coral can be made out. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 107) > 0.993 ? "Y" : "X";
			let line = Math.abs(swell(x, y, index + 20) - 0.5);
			if (line < 0.015) return "Y";
			return line < 0.035 ? "Z" : "X";
		})
		.tile();
}

const BONE: Grid = ["00....00", "0W0000U0", ".0WWUU0.", "0U0000V0", "00....00"];
const SKULL: Grid = [".00000.", "0WWWWU0", "0W0W0U0", "0WWWUV0", ".0U0V0.", "..000.."];
const SHELL: Grid = ["..000..", ".0WWU0.", "0W0WU00", "00..0U0", "....00."];
const STAR: Grid = ["...0...", "..0p0..", "00ppq00", ".0pqq0.", ".0q0q0.", ".00.00."];
const TUFT: Grid = ["..n..n..", ".n0nn0n.", "..mn.m..", "n.mm.mn.", ".mmmmmm."];

/** Its tiles, with the pools under a name of their own. */
function drawTiles(): TileSet {
	return {
		...nameSlabs(drawSand),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks(
			"crack",
			[0, 1, 2, 3].map((index) => DUNGEON_TILES[`crack-${index}`]!),
		),
		...nameMarks("moss", [
			drawScatter([
				[TUFT, 4, 5],
				[STAR, 20, 18],
			]),
			drawScatter([
				[TUFT, 16, 8],
				[TUFT, 7, 19],
			]),
			drawScatter([
				[TUFT, 19, 21],
				[SHELL, 5, 8],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[BONE, 6, 9],
				[SHELL, 20, 20],
			]),
			drawScatter([
				[SKULL, 17, 9],
				[BONE, 7, 21],
			]),
			drawScatter([
				[SHELL, 8, 14],
				[SHELL, 19, 8],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawBranches(drawFace(1), "pqr", 1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawBranches(drawFace(3), "OPQ", 5)),
		...halves("post", drawPost()),
		...halves("niche", drawNiche()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(1)),
		"vein-0": drawEggs([
			[10, 18, 5],
			[20, 15, 5.4],
			[17, 24, 4],
		]),
		"vein-1": drawEggs([
			[15, 16, 6],
			[24, 22, 4],
		]),
		"vein-2": drawEggs([
			[8, 21, 4],
			[17, 18, 5.6],
			[26, 23, 3.4],
		]),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: coral on the walls, violet sand on the floor, and bone. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fcffd8",
	2: "#c8f078",
	3: "#5c9c48",
	a: "#483c5c",
	b: "#65557c",
	c: "#392e4c",
	d: "#261e38",
	e: "#54466a",
	f: "#8c7ca4",
	A: "#ffb4a4",
	B: "#ec7c7c",
	C: "#c45468",
	D: "#8c3858",
	E: "#582448",
	G: "#c45c70",
	H: "#983e5c",
	I: "#6a2c4e",
	J: "#401c3c",
	T: "#fff4dc",
	U: "#dcc8b0",
	V: "#94806c",
	W: "#fff8e8",
	O: "#a4f0d8",
	P: "#48b8a8",
	Q: "#20687c",
	p: "#ffd078",
	q: "#e8903c",
	r: "#9c5028",
	m: "#2c7c74",
	n: "#58c0a0",
	X: "#140c20",
	Y: "#321c3c",
	Z: "#22142c",
};

/** The colors of the pools: a green nothing else of the ruins has. */
const BANE: Palette = {
	o: "#0c2418",
	r: "#c8ff70",
	h: "#f8ffc0",
	b: "#a8f050",
	l: "#90e048",
	p: "#4ca834",
	d: "#2c7830",
};

/** The pools, drawn as thick as any other poison and in their own green. */
function drawPools(): { tiles: TileSet; palette: Palette } {
	let named = Object.entries(drawTerrain("poison").tiles).map(([name, grid]) => [
		name.replace("poison", "bane"),
		grid,
	]);
	return { tiles: Object.fromEntries(named) as TileSet, palette: BANE };
}

/** The look of the nest of the Hydra. */
export const REEF_LOOK: StyleLook = {
	draw: () => ({
		...joinKits({ tiles: drawTiles(), palette: PALETTE }, drawPools()),
		light: {
			night: { color: "#101d38", strength: 0.95 },
			vein: {
				reach: [
					[22, 1],
					[30, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#c4f070",
				rings: [
					[9, 0.24],
					[18, 0.14],
					[30, 0.07],
				],
				pace: 0.14,
			},
			floor: null,
		},
	}),
};
