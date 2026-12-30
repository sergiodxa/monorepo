/**
 * The den of Fafnir: the hall of a king it has filled with gold. The treasure is in heaps against the walls, a worn rug with
 * the sun of that king lies in the middle, and its banners still hang.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import { grain, Sketch, TILE } from "../sketch";

import type { DenPaper, Spot } from "./brush";

import { MIDDLE } from "./brush";

import type { DenLook } from "./index";

/** The colors of the treasure. */
const GOLD = {
	shine: "#fff4b0",
	light: "#f8cc50",
	body: "#d09028",
	shadow: "#8c5420",
	edge: "#2c1620",
} as const;

/** A heap of coins: its middle and its size. */
type Heap = readonly [at: Spot, size: Spot];

/** The heaps, in the corners and along the walls. */
const HEAPS: ReadonlyArray<Heap> = [
	[
		[70, 520],
		[92, 52],
	],
	[
		[166, 540],
		[70, 26],
	],
	[
		[892, 520],
		[96, 54],
	],
	[
		[790, 542],
		[66, 24],
	],
	[
		[44, 300],
		[38, 62],
	],
	[
		[918, 330],
		[40, 66],
	],
	[
		[222, 104],
		[52, 20],
	],
	[
		[650, 104],
		[84, 24],
	],
	[
		[46, 176],
		[40, 34],
	],
];

/** What else is in the treasure, by keys of its colors. */
const CROWN = [
	"0....00....0",
	"b0..0ab0..0b",
	"ab00abb000bb",
	"abbaabbabbbc",
	"0abrbbgbbrc0",
	"0abbbbbbbcc0",
	".0000000000.",
];
const CUP = [
	".00000000.",
	"0aabbbbcc0",
	"0abbbbbcc0",
	".0abbbbc0.",
	"..0abbc0..",
	"...0bc0...",
	"...0bc0...",
	"..0abcc0..",
	".00000000.",
];
const SWORD = [
	"............00..........",
	"...........0bb0.........",
	"0000000000000b0000......",
	"0wwwwwwwwwww0b0rrr00000.",
	"0vvvvvvvvvvv0b0rrr0abb0.",
	"0000000000000b000000000.",
	"...........0bb0.........",
	"............00..........",
];
const GEM = ["..000..", ".0xyy0.", "0xxyyz0", "0xyyzz0", ".0yzz0.", "..0z0..", "...0..."];
const COLORS: Palette = {
	0: GOLD.edge,
	a: GOLD.shine,
	b: GOLD.light,
	c: GOLD.shadow,
	r: "#c83c50",
	g: "#4cb470",
	w: "#e8ecf8",
	v: "#8c94b4",
};

/** The three kinds of gem. */
const GEMS: ReadonlyArray<Palette> = [
	{ 0: "#200c24", x: "#ffb0c0", y: "#dc3c5c", z: "#801c44" },
	{ 0: "#0c1c24", x: "#b8ffd8", y: "#34b478", z: "#14604c" },
	{ 0: "#0c1034", x: "#c0e0ff", y: "#4084e0", z: "#1c3c94" },
];

/** Where the best of it lies. */
const PIECES: ReadonlyArray<readonly [grid: ReadonlyArray<string>, at: Spot, isTurned: boolean]> = [
	[CROWN, [84, 486], false],
	[CUP, [130, 516], false],
	[SWORD, [36, 470], true],
	[CROWN, [860, 478], false],
	[SWORD, [822, 512], false],
	[CUP, [904, 500], false],
	[CUP, [204, 100], false],
	[CROWN, [640, 98], false],
	[SWORD, [684, 104], true],
	[CUP, [40, 282], false],
	[CROWN, [900, 306], false],
];

/** Pours a heap: coins one over another, lighter toward its top, and loose ones around it. */
function pour(paper: DenPaper, [at, size]: Heap, salt: number): void {
	let [wide, tall] = size;
	let count = Math.round((wide * tall) / 11);
	paper.patch(at, size, (across, down, [x, y]) => {
		let away = Math.hypot(across / wide, down / tall) + (grain(x >> 2, y >> 2, salt) - 0.5) * 0.16;
		if (away > 0.86) return away < 0.94 ? [GOLD.edge, 0.7] : null;
		return [grain(x >> 1, y >> 1, salt + 1) > 0.5 ? GOLD.shadow : "#6c3c1c", 1];
	});
	for (let index = 0; index < count; index++) {
		let turn = grain(index, 1, salt) * Math.PI * 2;
		let far = Math.sqrt(grain(index, 2, salt)) * (index % 9 === 0 ? 1.35 : 0.84);
		let y = at[1] - tall + (index / count) * tall * 2;
		let down = (y - at[1]) / tall;
		if (index % 9 !== 0 && Math.abs(down) > 0.84) continue;
		let reach = index % 9 === 0 ? far : Math.cos(turn) * Math.sqrt(Math.max(0, 0.72 - down * down));
		let x = at[0] + (index % 9 === 0 ? Math.cos(turn) * far : reach) * wide;
		layCoin(paper, [x, index % 9 === 0 ? at[1] + Math.sin(turn) * far * tall : y], down);
	}
}

/** Lays a coin, seen a little from the side. */
function layCoin(paper: DenPaper, at: Spot, down: number): void {
	paper.patch(at, [4, 3], (across, below) => {
		let away = Math.hypot(across / 4.2, below / 2.8);
		if (away > 1) return null;
		if (away > 0.72 && below >= 0) return [GOLD.edge, 1];
		if (below < 0 && across < 0) return [down < 0.2 ? GOLD.shine : GOLD.light, 1];
		return [down < 0.5 ? GOLD.light : GOLD.body, 1];
	});
}

/** The rug of the king: its size, and how far from its edge its border is. */
const RUG = { wide: 212, tall: 140 } as const;

/** Spreads the rug, worn and torn by claws, with a sun in its middle. */
function spreadRug(paper: DenPaper): void {
	paper.patch(MIDDLE, [RUG.wide, RUG.tall], (across, down, [x, y]) => {
		let away = Math.hypot(across / RUG.wide, down / RUG.tall);
		if (away > 1 - grain(x >> 3, y >> 3, 51) * 0.03) return null;
		let claw = [0, 1, 2].some((one) => {
			let off = across - 60 - one * 17 - Math.sin(down * 0.03) * 12 - down * 0.45;
			return Math.abs(off) < 2.4 && down > -66 && down < 58 - one * 12;
		});
		if (claw || grain((x + (y >> 2)) >> 3, y >> 2, 52) < 0.025) return null;
		let thread = (x + y) % 4 === 0 ? 0.08 : 0;
		if (away > 0.965) return ["#c89038", 0.55];
		if (away > 0.86) {
			let turn = (Math.atan2(down / RUG.tall, across / RUG.wide) / Math.PI) * 24;
			return Math.abs((turn - Math.floor(turn)) * 2 - 1) > (away - 0.86) * 9
				? ["#5c1c40", 0.72 + thread]
				: ["#c89038", 0.45];
		}
		if (away > 0.83) return ["#c89038", 0.5];
		let ray = Math.cos(Math.atan2(down * 1.5, across) * 12);
		if (away < 0.2 || (away < 0.3 + Math.max(0, ray) * 0.2 && away > 0.24))
			return ["#c89038", 0.42 + thread];
		return ["#6c1c3c", 0.62 + thread];
	});
}

/** Hangs a banner from the far wall, with the sun of the king. */
function hang(paper: DenPaper, middle: number): void {
	paper.patch([middle, 60], [19, 34], (across, down) => {
		let end = 26 + (Math.abs(across) > 9 ? 7 : Math.abs(across) * 0.7);
		if (down > end || down < -26) return down < -26 && down > -30 ? [GOLD.body, 1] : null;
		if (Math.abs(across) > 17.5 || down > end - 1.5) return [GOLD.edge, 1];
		if (Math.abs(across) > 14.5) return [GOLD.light, 1];
		let away = Math.hypot(across, down + 4);
		let ray = Math.cos(Math.atan2(down + 4, across) * 8);
		if (away < 5 || (away > 6.5 && away < 8.5 + ray * 3)) return [GOLD.light, 1];
		return [Math.sin(across * 0.5) > 0.4 ? "#801c40" : "#a82c50", 1];
	});
}

/** The pillar of the den: a column of the hall with gold at both ends and coins at its foot. */
function drawColumn(): string[] {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let across = Math.abs(x - 15.5);
			let half = 8;
			if (y < 12) half = 13 - Math.floor(y / 5);
			else if (y > 50) half = 10 + Math.floor((y - 50) / 3);
			if (y < 1 || y > 61 || across > half) return null;
			if (across > half - 1 || y === 1 || y === 61 || y === 12) return "0";
			if (y > 50) {
				let coin = (x + Math.floor(y / 3) * 3) % 6;
				if (coin === 0 || y % 3 === 0) return "s";
				return coin < 3 ? "h" : "g";
			}
			if (y < 12) return x < 13 ? "h" : "g";
			if ((x - 8) % 5 === 0) return "c";
			return x < 13 ? "a" : "b";
		})
		.grid();
}

/** The den of Fafnir. The left of its wall is kept clear, since the door of Tiamat may open there. */
export const FAFNIR_DEN: DenLook = {
	paint(paper) {
		spreadRug(paper.onFloor());
		for (let [index, heap] of HEAPS.entries()) pour(paper, heap, 60 + index * 3);
		for (let index = 0; index < 60; index++) {
			let turn = grain(index, 1, 90) * Math.PI * 2;
			let far = 1.1 + grain(index, 2, 90) * 0.75;
			layCoin(
				paper,
				[MIDDLE[0] + Math.cos(turn) * 230 * far, MIDDLE[1] + Math.sin(turn) * 130 * far],
				0.4,
			);
		}
		for (let [grid, at, isTurned] of PIECES) paper.stamp(grid, COLORS, at, isTurned);
		for (let index = 0; index < 22; index++) {
			let [[x, y], [wide, tall]] = HEAPS[index % HEAPS.length]!;
			let spot: Spot = [
				Math.round(x + (grain(index, 3, 91) - 0.5) * wide * 1.3),
				Math.round(y + (grain(index, 4, 91) - 0.5) * tall * 1.2),
			];
			paper.stamp(GEM, GEMS[index % GEMS.length]!, spot);
		}
		paper.onWall();
		for (let middle of [598, 652, 706, 760]) hang(paper, middle);
	},
	pillar: drawColumn,
	palette: {
		0: GOLD.edge,
		a: "#a490b8",
		b: "#74608c",
		c: "#4c3c64",
		h: GOLD.shine,
		g: GOLD.light,
		s: GOLD.shadow,
	},
};
