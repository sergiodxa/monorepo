/**
 * The den of Ladon: the garden at the end of the world. A round path of pale stone goes between beds of flowers, the tree of
 * the golden apples covers the wall, and some of its fruit has fallen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain, Sketch, TILE } from "../sketch";

import type { DenPaper, Spot } from "./brush";

import { MIDDLE, SIZE } from "./brush";

import type { DenLook } from "./index";

/** An apple of gold, by keys of its colors. */
const APPLE = [
	".....00.....",
	"....0s0gg...",
	"..000s0gg0..",
	".0aab0bbb0..",
	"0aaabbbbbc0.",
	"0ahabbbbcc0.",
	"0aabbbbbcc0.",
	"0abbbbbccc0.",
	".0bbbbccc0..",
	"..0bccc00...",
	"...0000.....",
];
const GOLD = {
	0: "#2c1810",
	a: "#fff0a0",
	b: "#f4bc3c",
	c: "#b06c20",
	h: "#ffffff",
	s: "#6c4828",
	g: "#68b04c",
};

/** The apples on the floor, close to the walls. */
const FALLEN: ReadonlyArray<Spot> = [
	[214, 128],
	[566, 122],
	[700, 142],
	[52, 300],
	[894, 402],
	[128, 512],
	[806, 512],
	[352, 118],
	[78, 160],
];

/** The path around the middle: the size of its outer edge, and the share of it that is garden again. */
const PATH = { wide: 246, tall: 168, inner: 0.76, core: 0.4 } as const;

/** The beds of flowers in the corners, and the color of each. */
const BEDS: ReadonlyArray<readonly [at: Spot, size: Spot, petals: string, heart: string]> = [
	[[104, 214], [66, 40], "#e898c0", "#fff0b0"],
	[[850, 232], [66, 40], "#a8b4f8", "#fff0b0"],
	[[112, 462], [70, 36], "#f0e4f4", "#f4bc3c"],
	[[846, 470], [74, 36], "#e898c0", "#fff0b0"],
];

/** Paves a round path of pale slabs, with grass between them. */
function pave(paper: DenPaper): void {
	paper.patch(MIDDLE, [PATH.wide, PATH.tall], (across, down, [x, y]) => {
		let away = Math.hypot(across / PATH.wide, down / PATH.tall);
		let isRing = away <= 1 && away > PATH.inner;
		let isCore = away < PATH.core;
		if (!isRing && !isCore) return null;
		let turn = Math.atan2(down / PATH.tall, across / PATH.wide) / (Math.PI * 2) + 0.5;
		let count = isRing ? 40 : 12;
		let row = isRing ? Math.floor((away - PATH.inner) / 0.12) : Math.floor(away / 0.2);
		let slab = turn * (isRing ? count : count * (row + 0.5)) + row * 0.5;
		let within = slab - Math.floor(slab);
		let depth = isRing ? ((away - PATH.inner) % 0.12) / 0.12 : (away % 0.2) / 0.2;
		let which = grain(Math.floor(slab), row, isRing ? 11 : 12);
		if (which < 0.1) return null;
		if (within < 0.07 || depth < 0.09) return ["#142818", 0.75];
		if (within < 0.16 || depth > 0.86) return ["#c8d0a8", 0.44];
		let speck = grain(x >> 1, y >> 1, 13) > 0.92 ? 0.12 : 0;
		return [which > 0.6 ? "#a4b090" : "#849478", 0.4 + speck];
	});
}

/** Plants a bed: dark leaves with an edge of small stones, and flowers over them. */
function plant(paper: DenPaper, [at, size, petals, heart]: (typeof BEDS)[number]): void {
	let [wide, tall] = size;
	paper.patch(at, size, (across, down, [x, y]) => {
		let away = Math.hypot(across / wide, down / tall) + (grain(x >> 3, y >> 3, 15) - 0.5) * 0.12;
		if (away > 1) return null;
		if (away > 0.88) return (x + y) % 9 < 2 ? ["#142018", 0.9] : ["#94a08c", 0.8];
		let leaf = grain(x >> 1, y >> 1, 16);
		if (leaf > 0.7) return ["#5c9c4c", 0.9];
		return leaf > 0.3 ? ["#2c6438", 0.9] : ["#183c28", 0.9];
	});
	let count = Math.round((wide * tall) / 95);
	for (let index = 0; index < count; index++) {
		let turn = grain(index, 1, wide + at[0]) * Math.PI * 2;
		let far = Math.sqrt(grain(index, 2, wide + at[0])) * 0.78;
		let spot: Spot = [at[0] + Math.cos(turn) * wide * far, at[1] + Math.sin(turn) * tall * far];
		paper.patch(spot, [3, 3], (across, down) => {
			let away = Math.abs(across) + Math.abs(down);
			if (away > 4 || (Math.abs(across) === Math.abs(down) && away > 2)) return null;
			if (away < 2) return [heart, 1];
			return [petals, 1];
		});
	}
}

/** Grows the tree on the far wall: its trunk, its branches to both sides, and a crown of leaves full of apples. */
function growTree(paper: DenPaper, middle: number, half: number): void {
	paper.patch([middle, 64], [half, 34], (across, down, [, y]) => {
		let trunk = 15 + Math.max(0, down - 8) * 0.55;
		if (Math.abs(across) > trunk || y > 95) return null;
		if (Math.abs(across) > trunk - 2) return ["#1c1018", 1];
		let bark = Math.sin(across * 0.7 + Math.sin(y * 0.2) * 1.5);
		if (bark > 0.75) return ["#40281c", 1];
		return across < 0 ? ["#94704c", 1] : ["#64442f", 1];
	});
	let crowns = Math.round(half / 19);
	for (let layer of [0, 1, 2]) {
		for (let index = -crowns; index <= crowns; index++) {
			let x = middle + (index + (layer % 2) * 0.5) * 17;
			let y = 30 + layer * 13 - Math.abs(index) * (layer === 2 ? -1.4 : 0.6);
			if (layer === 2 && Math.abs(index) < 2) continue;
			let size = 14 + grain(index, layer, 21) * 5;
			paper.patch([x, y], [20, 18], (across, down, at) => {
				let away = Math.hypot(across, down * 1.12) + (grain(at[0] >> 1, at[1] >> 1, 22) - 0.5) * 4;
				if (away > size) return null;
				if (away > size - 1.6) return ["#10261c", 1];
				let light = -across * 0.4 - down + (grain(at[0] >> 1, at[1] >> 1, 23) - 0.5) * 12;
				if (light > 6) return ["#7cc05c", 1];
				return light > -5 ? ["#3c8444", 1] : ["#1f5434", 1];
			});
		}
	}
	for (let index = 0; index < Math.round(half / 9); index++) {
		let x = middle - half * 0.86 + ((index + grain(index, 5, 24) * 0.5) * half * 1.72) / (half / 9);
		paper.stamp(APPLE, GOLD, [Math.round(x), Math.round(26 + grain(index, 6, 24) * 34)]);
	}
}

/** The pillar of the den: a young tree with an apple of gold. */
function drawTree(): string[] {
	let sketch = new Sketch(TILE * 2).each((x, y) => {
		let crown =
			Math.hypot((x - 15.5) / 14.5, (y - 18) / 16.5) + (grain(x >> 1, y >> 1, 31) - 0.5) * 0.12;
		if (crown <= 1) {
			if (crown > 0.9) return "0";
			let light = (15 - x) * 0.3 + (18 - y) + (grain(x >> 1, y >> 1, 32) - 0.5) * 12;
			if (light > 6) return "l";
			return light > -5 ? "m" : "n";
		}
		let half = 4 + (y > 52 ? (y - 52) * 0.55 : 0);
		let across = x - 15.5;
		if (y < 30 || y > 61 || Math.abs(across) > half) return null;
		if (Math.abs(across) > half - 1 || y === 61) return "0";
		return across < 0 ? "t" : "u";
	});
	let small = APPLE.slice(2).map((row) => row.replaceAll("s", "0").replaceAll("g", "l"));
	return sketch.stamp(small, 4, 18).stamp(small, 17, 9).grid();
}

/** The den of Ladon. */
export const LADON_DEN: DenLook = {
	paint(paper) {
		pave(paper.onFloor());
		for (let bed of BEDS) plant(paper, bed);
		for (let index = 0; index < 150; index++) {
			let x = 36 + grain(index, 1, 18) * (SIZE.width - 72);
			let y = 100 + grain(index, 2, 18) * 440;
			paper.patch([x, y], [3, 3], (across, down) =>
				across === Math.round(down * 0.5) || across === -down - 1 ? ["#6cac54", 0.6] : null,
			);
		}
		for (let at of FALLEN) paper.stamp(APPLE, GOLD, at);
		growTree(paper.onWall(), 358, 56);
		growTree(paper, 676, 104);
	},
	pillar: drawTree,
	palette: {
		...GOLD,
		0: "#10201a",
		l: "#7cc05c",
		m: "#3c8444",
		n: "#1f5434",
		t: "#94704c",
		u: "#5c3e2c",
	},
};
