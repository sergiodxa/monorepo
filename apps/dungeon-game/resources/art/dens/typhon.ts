/**
 * The den of Typhon: the prison under the volcano. The chains that held him lie broken on the floor and hang from the
 * wall, and his fists have left it cracked, with embers far down in the cracks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain, Sketch, TILE } from "../sketch";

import type { DenPaper, Spot } from "./brush";

import { curve, MIDDLE, SIZE } from "./brush";

import type { DenLook } from "./index";

/** The colors of the chains, from their light to their outline. */
const IRON = { light: "#b8a8b4", body: "#786880", shadow: "#443a54", edge: "#140e1e" } as const;

/** How long a link of a chain is, in pixels, and half its width. */
const LINK = { long: 26, half: 10 } as const;

/** The chains on the floor, each from the wall it was fixed to. */
const CHAINS: ReadonlyArray<readonly [Spot, Spot, Spot, Spot]> = [
	[
		[36, 470],
		[120, 400],
		[90, 330],
		[214, 372],
	],
	[
		[924, 250],
		[860, 330],
		[800, 210],
		[716, 292],
	],
	[
		[690, 540],
		[720, 470],
		[820, 500],
		[850, 440],
	],
	[
		[300, 100],
		[300, 170],
		[230, 190],
		[262, 236],
	],
];

/** Where a fist landed: its middle and its size. */
const BLOWS: ReadonlyArray<readonly [at: Spot, size: number]> = [
	[MIDDLE, 88],
	[[246, 452], 46],
	[[742, 392], 50],
	[[640, 190], 36],
	[[352, 216], 32],
];

/** Lays a chain along a curve: links seen from the front and from their side in turns. */
function layChain(paper: DenPaper, points: ReadonlyArray<Spot>): void {
	paper.trail(points, LINK.half + 5, ({ off, run }) => {
		let place = run / LINK.long;
		let within = (place - Math.floor(place)) * LINK.long - LINK.long / 2;
		let isFront = Math.floor(place) % 2 === 0;
		if (!isFront) {
			if (Math.abs(off) > 4) return Math.abs(off - 3) < 5 ? ["#0a0612", 0.4] : null;
			if (Math.abs(off) > 2.6) return [IRON.edge, 1];
			return [off < 0 ? IRON.light : IRON.shadow, 1];
		}
		let away = Math.hypot(within / (LINK.long * 0.62), off / LINK.half);
		if (away > 1)
			return Math.hypot(within / 16, (off - 4) / LINK.half) < 1 ? ["#0a0612", 0.4] : null;
		if (away > 0.86 || (away < 0.52 && away > 0.4)) return [IRON.edge, 1];
		if (away <= 0.4) return null;
		return [off < -2 ? IRON.light : IRON.body, 1];
	});
}

/** Breaks the floor around a blow: a sunken ring of slabs, and cracks that leave it with an ember at their bottom. */
function breakFloor(paper: DenPaper, at: Spot, size: number): void {
	paper.patch(at, [size, Math.round(size * 0.72)], (across, down, [x, y]) => {
		let turn = Math.atan2(down / 0.72, across);
		let away = Math.hypot(across, down / 0.72) / size;
		let edge = 0.86 + Math.sin(turn * 5 + size) * 0.06 + Math.sin(turn * 11) * 0.04;
		if (away > edge) return null;
		if (away > edge - 0.07) return down < 0 ? ["#0a0616", 0.85] : ["#8a6c9c", 0.5];
		return ["#120a20", 0.3 + grain(x >> 2, y >> 2, 4) * 0.14];
	});
	let count = Math.round(size / 9);
	for (let index = 0; index < count; index++) {
		let turn = ((index + grain(index, size, 9) * 0.6) / count) * Math.PI * 2;
		let [cos, sin] = [Math.cos(turn), Math.sin(turn) * 0.74];
		let [near, far] = [size * 0.25, size * (1.15 + grain(index, 2, size) * 0.75)];
		let bend = (grain(index, 7, size) - 0.5) * size * 0.7;
		let point = (reach: number, side: number): Spot => [
			at[0] + cos * reach - sin * side,
			at[1] + sin * reach + cos * side,
		];
		let points = curve([
			point(near, 0),
			point(far * 0.4, bend),
			point(far * 0.7, -bend),
			point(far, 0),
		]);
		paper.trail(points, 6, ({ off, run, share }) => {
			let half = 3.4 * (1 - share) + 0.8 + Math.sin(run * 0.9) * 0.5;
			if (Math.abs(off) < half * 0.45 && share < 0.72) return ["#9c3a28", 0.85];
			if (Math.abs(off) < half) return ["#0c0616", 0.9];
			return off < 0 && Math.abs(off) < half + 1.4 ? ["#7c6092", 0.4] : null;
		});
	}
}

/** Hangs a broken chain from a ring of the far wall. */
function hangChain(paper: DenPaper, x: number, length: number): void {
	paper.patch([x, 42], [11, 11], (across, down) => {
		let away = Math.hypot(across, down);
		if (away > 10.5) return null;
		return away > 8 || away < 4 ? [IRON.edge, 1] : [down < 0 ? IRON.light : IRON.body, 1];
	});
	layChain(paper, [
		[x, 46],
		[x, 46 + length],
	]);
}

/** The pillar of the den: a post of black stone with the end of a chain still around it. */
function drawPost(): string[] {
	let sketch = new Sketch(TILE * 2);
	sketch.each((x, y) => {
		let half = 9 + (y > 52 ? 3 : 0) - (y < 8 ? Math.round((8 - y) * 0.7) : 0);
		let across = x - 15.5;
		if (y < 2 || y > 61 || Math.abs(across) > half) return null;
		if (Math.abs(across) > half - 1 || y > 60 || y === 2) return "0";
		let isChain = (y > 24 && y < 32) || (y > 38 && y < 46);
		if (isChain) {
			let link = (x + (y > 36 ? 4 : 0)) % 8;
			if (y === 25 || y === 31 || y === 39 || y === 45 || link === 0) return "0";
			return link < 4 ? "l" : "m";
		}
		if (Math.abs(across + 2 + Math.sin(y * 0.5) * 2) < 0.8 && y > 46) return "r";
		if (across < -4) return "a";
		return across < 3 ? "b" : "c";
	});
	return sketch.grid();
}

/** The den of Typhon. */
export const TYPHON_DEN: DenLook = {
	paint(paper) {
		paper.onFloor();
		for (let [at, size] of BLOWS) breakFloor(paper, at, size);
		for (let bends of CHAINS) layChain(paper, curve(bends));
		for (let index = 0; index < 90; index++) {
			let at: Spot = [40 + grain(index, 1, 5) * (SIZE.width - 80), 100 + grain(index, 2, 5) * 440];
			if (Math.hypot(at[0] - MIDDLE[0], (at[1] - MIDDLE[1]) * 1.3) < 150) continue;
			let size = 2 + Math.floor(grain(index, 3, 5) * 5);
			paper.patch(at, [size, size - 1], (across, down) => {
				if (Math.abs(across) + Math.abs(down) > size) return null;
				if (Math.abs(across) + Math.abs(down) > size - 1) return ["#120c1c", 0.9];
				return [down < 0 ? "#6c5a78" : "#40344e", 0.95];
			});
		}
		paper.onWall();
		hangChain(paper, 336, 40);
		hangChain(paper, 392, 28);
		hangChain(paper, 592, 34);
		hangChain(paper, 672, 46);
		hangChain(paper, 736, 24);
	},
	pillar: drawPost,
	palette: {
		0: "#120c1c",
		a: "#6c5c7c",
		b: "#4a3e5c",
		c: "#302842",
		l: "#b8a8b4",
		m: "#786880",
		r: "#d85030",
	},
};
