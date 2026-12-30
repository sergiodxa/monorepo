/**
 * The details drawn flat on the floor of a room: footprints that stop, a shadow with nothing to cast it, a flower, a
 * puddle with the moon in it, sorted leaves and a row of mushrooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import { grain, Sketch, TILE } from "../sketch";
import { outline } from "../town/props";

/** The colors of what is on the floor. The clear ones let the slabs of any stratum show. */
export const FLOOR_COLORS: Palette = {
	0: "#14101c",
	_: "#0a081877",
	f: "#ece4d4d8",
	F: "#ece4d488",
	x: "#0604128c",
	X: "#06041250",
	g: "#5cb850",
	G: "#38803c",
	m: "#ffffff",
	M: "#d4dcf0",
	y: "#ffd04c",
	Y: "#e08c30",
	b: "#5488d8",
	B: "#345c9c",
	S: "#a8ccf4",
	n: "#101c48",
	N: "#1c3068",
	l: "#6c8cc8",
	L: "#b8d0f4",
	i: "#fff4b8",
	r: "#d85038",
	R: "#983028",
	o: "#e89038",
	O: "#a85c24",
	k: "#e8d8bc",
	K: "#b89c80",
};

/** The print of a boot full of dust that walks to the right: its sole and its heel, with the shade under them. */
const PRINT = [".ff.ffff.", "fff.fffff", "fff.fffff", ".FF.FFFF.", ".__.____."] as const;

/** Somebody's steps from the left, clearer the newer they are, and both feet together where they stop. */
export function drawFootprints(): Sketch {
	let sketch = new Sketch(TILE, TILE * 5);
	let print = (x: number, y: number, isOld: boolean) => {
		let rows = isOld ? PRINT.map((row) => row.replaceAll("f", "F")) : PRINT;
		sketch.stamp(rows, x, y);
	};
	for (let step = 0; step < 9; step++) print(3 + step * 15, step % 2 === 0 ? 8 : 19, step < 3);
	print(138, 8, false);
	print(138, 19, false);
	return sketch;
}

/** The shadow of a pillar, from its foot to its head, away from the light of every room. */
export function drawShadow(): Sketch {
	return new Sketch(TILE * 2, TILE * 3).each((x, y) => {
		let [across, down] = [x - 10, y - 10];
		let far = across * 0.87 + down * 0.5;
		let side = Math.abs(down * 0.87 - across * 0.5);
		let half = 9.4;
		if (far < 7) half = 12;
		else if (far > 70) half = 11;
		let past = Math.max(side - half, -far, far - 80);
		if (past > 1) return null;
		return past > -0.6 ? "X" : "x";
	});
}

/** A flower that found its way between two slabs, and a small can to water it. */
export function drawFlower(): Sketch {
	let sketch = new Sketch();
	sketch.stamp(
		[
			"...mm...",
			".mmMmmm.",
			".mMyyMm.",
			"mmyyYymm",
			".mMyYMm.",
			".mmmMmm.",
			"...gm...",
			"...g..g.",
			".g.gGgg.",
			".gggGg..",
			"..ggG...",
			"...gG...",
		],
		5,
		10,
	);
	sketch.stamp(
		[
			"...bbbb.....",
			"..b....b....",
			".bSbbbbb..bb",
			".bSbbbbB.bb.",
			".bSbbbbBbb..",
			".bbbbbbBb...",
			".bbbbbBB....",
			".BBBBBBB....",
		],
		17,
		17,
	);
	outline(sketch);
	return sketch.each((x, y) => {
		let isUnder = Math.hypot((x - 23) / 8, (y - 26) / 2.4) < 1;
		let isEarth = Math.hypot((x - 9) / 6, (y - 23) / 2.6) < 1;
		return sketch.grid()[y]![x] === "." && (isUnder || isEarth) ? "_" : null;
	});
}

/** Where the sky of the puddle has a star. */
const STARS = [
	[14, 15],
	[21, 21],
	[28, 12],
	[33, 23],
	[50, 20],
	[45, 25],
] as const;

/** A puddle with the night of outside in it: the moon, some stars and one ring where a drop fell. */
export function drawPuddle(): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		let wave = Math.sin(x / 5) * 0.06 + Math.sin(x / 2.7 + 1) * 0.03;
		let far = Math.hypot((x - 31.5) / 28, (y - 17) / 12) + wave;
		if (far > 1) return null;
		if (far > 0.93) return y < 14 ? "0" : "l";
		if (Math.hypot(x - 40, y - 15) < 5.2) {
			return Math.hypot(x - 37.6, y - 13.4) < 4.6 ? "n" : "i";
		}
		if (STARS.some(([column, row]) => column === x && row === y)) return "i";
		if (STARS.some(([column, row]) => Math.abs(column - x) + Math.abs(row - y) === 1)) return "l";
		let ring = Math.hypot((x - 20) / 1.8, y - 17);
		if (Math.abs(ring - 4) < 0.4 && grain(x, y, 421) < 0.7) return "l";
		return y > 19 ? "N" : "n";
	});
}

/** The colors a leaf goes through, from the branch to the floor, each with its darker half. */
const AUTUMN = [
	["g", "G"],
	["y", "Y"],
	["r", "R"],
] as const;

/** A leaf of each size, lit half and dark half, with its stem down. */
const LEAVES = [
	[
		"....l..",
		"...ll..",
		"..llld.",
		".llldd.",
		".lllddd",
		".llddd.",
		"..ddd..",
		".d.....",
		"d......",
	],
	["....l.", "...ll.", "..lld.", ".llldd", ".lldd.", "..dd..", ".d....", "d....."],
	["...l.", "..ll.", ".lldd", ".ldd.", "..d..", ".d..."],
	["..l.", ".ld.", ".ldd", "..d.", ".d.."],
] as const;

/** Three rows of fallen leaves, one for each color, and in each from the largest to the smallest. */
export function drawLeaves(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [row, [light, dark]] of AUTUMN.entries()) {
		let x = 4;
		for (let index = 0; index < 7; index++) {
			let leaf = LEAVES[Math.min(LEAVES.length - 1, index >> 1)]!;
			let rows = leaf.map((line) => line.replaceAll("l", light).replaceAll("d", dark));
			sketch.stamp(rows, x, 10 + row * 10 - leaf.length);
			x += leaf[0].length + 2;
		}
	}
	return sketch;
}

/** A brown mushroom of a size, by the middle of its foot. */
function mushroom(sketch: Sketch, x: number, y: number, size: number): void {
	sketch.fill(x - 2, y - size, 4, size, "k").fill(x + 1, y - size, 1, size, "K");
	sketch.each((column, line) => {
		let far = Math.hypot((column - x + 0.5) / (size * 0.95), (line - y + size) / (size * 0.8));
		if (far > 1 || line > y - size + 1) return null;
		if (grain(column >> 1, line >> 1, 431 + size) < 0.12) return "k";
		return line > y - size - 1 || column > x + size * 0.4 ? "O" : "o";
	});
}

/** Mushrooms in a row, and in the place of one of them a cup of tea on its saucer. */
export function drawMushrooms(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [x, y, size] of [
		[8, 26, 6],
		[20, 28, 8],
		[47, 28, 7],
		[58, 25, 5],
	] as const) {
		mushroom(sketch, x, y, size);
	}
	sketch.stamp(
		[
			"..mmmmmmm...",
			".mOOOOOOOm..",
			".mmmmmmmmMmm",
			".mbmbmbmbM.m",
			".mmmmmmmmMmm",
			"..mmmmmmM...",
			"MmmmmmmmmmM.",
			".MMMMMMMMM..",
		],
		28,
		20,
	);
	outline(sketch);
	let steam = [
		[32, 16],
		[31, 14],
		[32, 12],
		[36, 15],
		[37, 13],
		[36, 11],
	] as const;
	for (let [x, y] of steam) sketch.fill(x, y, 1, 2, "M");
	let rows = sketch.grid();
	return sketch.each((x, y) => (rows[y]![x] === "." && y > 26 && y < 30 && x > 3 ? "_" : null));
}
