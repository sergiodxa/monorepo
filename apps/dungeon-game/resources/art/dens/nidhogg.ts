/**
 * The den of Nidhogg: a hollow it has gnawed under the tree of the world. Its roots come in from every side and end where
 * its teeth got to, over the bones of whatever fell down there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain, Sketch, TILE } from "../sketch";

import type { DenPaper, Spot } from "./brush";

import { curve, MIDDLE, SIZE } from "./brush";

import type { DenLook } from "./index";

/** The colors of the roots, from their light to their outline, and of the wood where they are bitten. */
const ROOT = {
	light: "#b48a68",
	body: "#7c5848",
	shadow: "#4c3438",
	edge: "#180e18",
	bitten: "#e4c48c",
} as const;

/** A root on the floor: its way in, and how thick it is where it enters. */
const ROOTS: ReadonlyArray<readonly [bends: readonly [Spot, Spot, Spot, Spot], thick: number]> = [
	[
		[
			[30, 250],
			[120, 210],
			[150, 330],
			[262, 268],
		],
		27,
	],
	[
		[
			[30, 380],
			[90, 420],
			[130, 380],
			[208, 418],
		],
		15,
	],
	[
		[
			[930, 330],
			[850, 380],
			[800, 270],
			[706, 336],
		],
		25,
	],
	[
		[
			[930, 500],
			[850, 470],
			[830, 530],
			[736, 500],
		],
		17,
	],
	[
		[
			[640, 96],
			[640, 150],
			[700, 150],
			[668, 212],
		],
		20,
	],
	[
		[
			[330, 96],
			[350, 140],
			[300, 150],
			[340, 196],
		],
		14,
	],
	[
		[
			[330, 544],
			[330, 500],
			[380, 510],
			[372, 468],
		],
		16,
	],
];

/** A skull and a bone, by keys of their colors. */
const SKULL = [
	"...000000...",
	"..0aaaaab0..",
	".0aaaaaabb0.",
	".0a00aa00b0.",
	".0a00aa00b0.",
	".0aaa00abb0.",
	"..0aaaabb0..",
	"...0a0a00...",
	"...000000...",
];
const LONG_BONE = [
	".00.........00..",
	"0aa0.......0aa0.",
	"0aaa0000000aaab0",
	".0aaaaaaaaaaabb0",
	"0abb0000000abb0.",
	"0bb0.......0bb0.",
	".00.........00..",
];
const BONES = { 0: "#1c1220", a: "#e0d0b4", b: "#a08c84" };

/** Where they lie. */
const LEFT: ReadonlyArray<readonly [Spot, "skull" | "bone", boolean]> = [
	[[108, 478], "skull", false],
	[[134, 494], "bone", false],
	[[220, 150], "bone", true],
	[[806, 180], "skull", true],
	[[776, 196], "bone", false],
	[[580, 506], "skull", false],
	[[612, 516], "bone", true],
	[[880, 420], "bone", false],
	[[246, 494], "bone", true],
	[[430, 128], "skull", true],
];

/** Digs the hollow where it sleeps: soil turned over in rings, darker toward the middle. */
function digHollow(paper: DenPaper): void {
	paper.patch(MIDDLE, [250, 170], (across, down, [x, y]) => {
		let turn = Math.atan2(down * 1.45, across);
		let away = Math.hypot(across, down * 1.45) / 246;
		let edge = 0.9 + Math.sin(turn * 7) * 0.05 + Math.sin(turn * 3 + 1) * 0.05;
		if (away > edge) return null;
		if (away > edge - 0.03) return down < 0 ? ["#0c0610", 0.8] : ["#9c745c", 0.4];
		let rut = (away * 9 + Math.sin(turn * 5) * 0.22) % 1;
		if (rut < 0.16 && grain(Math.floor(turn * 12), Math.floor(away * 9), 5) > 0.34)
			return ["#0c0610", 0.5];
		return ["#140a1a", 0.26 + (1 - away) * 0.24 + grain(x >> 2, y >> 2, 6) * 0.08];
	});
}

/** Lays a root, with its bark in lines and its end bitten off. */
function layRoot(paper: DenPaper, points: ReadonlyArray<Spot>, thick: number): void {
	paper.trail(points, thick + 9, ({ off, run, share }, [x, y]) => {
		let half = thick * (1 - share * 0.42) + Math.sin(run * 0.08 + thick) * 2;
		let bite = 0.93 - Math.abs(Math.sin(off * 0.36)) * 0.07;
		if (share > bite) return null;
		let away = Math.abs(off);
		if (away > half) return off > 0 && away < half + 8 ? ["#08040c", 0.42] : null;
		if (away > half - 1.6 || share > bite - 0.012) return [ROOT.edge, 1];
		if (share > bite - 0.07) return [grain(x >> 1, y >> 1, 3) > 0.6 ? "#b48c5c" : ROOT.bitten, 1];
		let fiber = off / 5.5 + Math.sin(run * 0.05) * 0.7;
		let depth = Math.abs(fiber - Math.round(fiber));
		if (depth < 0.12 && grain(Math.floor(run / 14), Math.round(fiber), 7) > 0.25)
			return [ROOT.shadow, 1];
		if (off < -half * 0.35) return [ROOT.light, 1];
		return [off < half * 0.4 ? ROOT.body : ROOT.shadow, 1];
	});
}

/** Twists the great root over a stretch of the far wall, with the bites of its teeth. */
function twistRoot(paper: DenPaper, [from, to]: Spot): void {
	paper.patch([(from + to) / 2, 62], [(to - from) / 2, 34], (_, __, [x, y]) => {
		let share = (x - from) / (to - from);
		let middle = 64 + Math.sin(share * 7) * 7;
		let half = 23 + Math.sin(share * 11 + 1) * 4 - Math.abs(share - 0.5) ** 4 * 330;
		let across = (y - middle) / half;
		if (Math.abs(across) > 1 || y > 95) return null;
		let tooth = Math.hypot((x - from - (to - from) * 0.42) / 34, (y - middle + half) / 26);
		if (tooth < 1 + Math.sin(x * 0.9) * 0.08)
			return tooth > 0.86 ? [ROOT.bitten, 1] : ["#100814", 1];
		if (Math.abs(across) > 0.93) return [ROOT.edge, 1];
		let fiber = across * 4 + Math.sin(share * 9) * 0.8;
		if (Math.abs(fiber - Math.round(fiber)) < 0.1) return [ROOT.shadow, 1];
		if (across < -0.4) return [ROOT.light, 1];
		return [across < 0.35 ? ROOT.body : ROOT.shadow, 1];
	});
}

/** The pillar of the den: a root that goes up, almost gnawed through at its waist. */
function drawStump(): string[] {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let waist = Math.abs(y - 30) / 30;
			let half = 4 + waist * waist * 9 + Math.sin(y * 0.6) * 0.8;
			let across = x - 15.5 - Math.sin(y * 0.1) * 1.5;
			if (y > 61 || Math.abs(across) > half) return null;
			if (Math.abs(across) > half - 1 || y === 61) return "0";
			if (y > 21 && y < 39) return (y + Math.floor(x / 3)) % 5 === 0 ? "f" : "e";
			let fiber = (across / half) * 3 + Math.sin(y * 0.16);
			if (Math.abs(fiber - Math.round(fiber)) < 0.14) return "c";
			if (across < -half * 0.35) return "a";
			return across < half * 0.4 ? "b" : "c";
		})
		.grid();
}

/** The den of Nidhogg. */
export const NIDHOGG_DEN: DenLook = {
	paint(paper) {
		digHollow(paper.onFloor());
		for (let [bends, thick] of ROOTS) layRoot(paper, curve(bends), thick);
		for (let [at, kind, isTurned] of LEFT) {
			paper.stamp(kind === "skull" ? SKULL : LONG_BONE, BONES, at, isTurned);
		}
		for (let index = 0; index < 130; index++) {
			let x = 40 + grain(index, 1, 8) * (SIZE.width - 80);
			let y = 100 + grain(index, 2, 8) * 440;
			paper.patch([x, y], [2, 1], (across, down) =>
				Math.abs(across) + Math.abs(down) > 2 ? null : [down > 0 ? "#6c4c40" : "#c8a070", 0.75],
			);
		}
		twistRoot(paper.onWall(), [292, 418]);
		twistRoot(paper, [570, 784]);
	},
	pillar: drawStump,
	palette: {
		0: "#180e18",
		a: "#b48a68",
		b: "#7c5848",
		c: "#4c3438",
		e: "#e4c48c",
		f: "#a87c50",
	},
};
