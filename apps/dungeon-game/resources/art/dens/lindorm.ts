/**
 * The den of Lindorm: a hall of ice with the ring of runes of a serpent that bites its own tail, the skin it has shed
 * against the walls, and the marks it leaves as it slithers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain, Sketch, TILE } from "../sketch";

import type { DenPaper, Spot } from "./brush";

import { curve, MIDDLE, ring } from "./brush";

import type { DenLook } from "./index";

/** The runes of the ring, five by seven. */
const RUNES: ReadonlyArray<ReadonlyArray<string>> = [
	["#....", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...."],
	["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
	["..#..", ".###.", "#.#.#", "..#..", "..#..", "..#..", "..#.."],
	["#....", "##...", "#.#..", "##...", "#.#..", "##...", "#...."],
	["#..#.", "#.#..", "##...", "#....", "##...", "#.#..", "#..#."],
	["..#..", ".#.#.", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
];

/** The marks of its body on the snow, each from one side of the room to another. */
const TRACKS: ReadonlyArray<readonly [Spot, Spot, Spot, Spot]> = [
	[
		[40, 200],
		[210, 120],
		[190, 330],
		[70, 440],
	],
	[
		[920, 470],
		[770, 560],
		[740, 350],
		[900, 260],
	],
	[
		[560, 540],
		[660, 500],
		[640, 460],
		[770, 470],
	],
];

/** The ring around the middle: its size and half its width. */
const RING = { wide: 214, tall: 146, half: 17 } as const;

/** Leaves the track of a body of scales, pressed in the frost. */
function press(paper: DenPaper, points: ReadonlyArray<Spot>, half: number): void {
	paper.trail(points, half + 5, ({ off, run, share }) => {
		let fade = Math.min(1, share * 6, (1 - share) * 6);
		let away = Math.abs(off);
		if (away > half) return ["#c8dcfc", 0.42 * fade * (1 - (away - half) / 5)];
		if (away > half - 2) return ["#0c1440", 0.5 * fade];
		let turn = (run + away * 0.9) % 13;
		return turn < 2.4 ? ["#a8c4f4", 0.24 * fade] : ["#0c1850", 0.2 * fade];
	});
}

/** Carves the serpent of the ring, with runes in its body and its head over its tail. */
function carveRing(paper: DenPaper): void {
	let points = ring(MIDDLE, [RING.wide, RING.tall], [-0.2, 0.78]);
	paper.trail(points, RING.half + 2, ({ off, share }) => {
		let half = RING.half * Math.min(1, (1 - share) * 5 + 0.2);
		let away = Math.abs(off);
		if (away > half) return null;
		if (away > half - 2) return ["#a4c0f0", 0.62];
		return away > half - 4 ? ["#081040", 0.6] : ["#1c3c84", 0.34];
	});
	let count = 34;
	for (let index = 1; index < count - 4; index++) {
		let place = points[Math.round((index / count) * (points.length - 1))]!;
		let rune = RUNES[Math.floor(grain(index, 3, 6) * RUNES.length)]!;
		paper.patch([place[0], place[1]], [5, 7], (across, down) => {
			let sign = rune[Math.floor((down + 7) / 2)]?.[Math.floor((across + 5) / 2)];
			return sign === "#" ? ["#8cd0f4", 0.72] : null;
		});
	}
	let [x, y] = points[0]!;
	paper.patch([x, y], [34, 24], (across, down) => {
		let [along, side] = [-across * 0.86 - down * 0.5, down * 0.86 - across * 0.5];
		let half = along < 0 ? 19 : 19 - along * 0.5;
		if (along < -22 || along > 26 || Math.abs(side) > half) return null;
		if (along < -20 || along > 24 || Math.abs(side) > half - 2) return ["#b4ccf4", 0.8];
		if (Math.hypot(along - 2, Math.abs(side) - 8) < 3.4) return ["#8cd0f4", 0.95];
		return along > 10 && Math.abs(side) < 1.4 ? ["#b4ccf4", 0.7] : ["#142c6c", 0.7];
	});
}

/** Lays a skin that has been shed: pale, almost clear, with its rows of scales and torn at one end. */
function shed(paper: DenPaper, points: ReadonlyArray<Spot>, thick: number): void {
	paper.trail(points, thick + 5, ({ off, run, share }) => {
		let half = thick * (1 - share * 0.8) + Math.sin(run * 0.07) * 2;
		let away = Math.abs(off);
		if (share < 0.05 && grain(Math.floor(off / 4), 1, 9) > share * 20) return null;
		if (away > half) return off > 0 && away < half + 4 ? ["#040a28", 0.4] : null;
		if (away > half - 1.4) return ["#5c74b0", 1];
		let row = Math.floor(run / 9);
		let across = (off + 60 + (row % 2) * 4.5) % 9;
		if (run % 9 < 1.3 || across < 1.2) return ["#8ca4d4", 0.9];
		return off < 0 ? ["#e8f0ff", 0.92] : ["#b4c8ec", 0.9];
	});
}

/** Hangs long ice from the far wall, with something of its shape frozen inside. */
function hangIce(paper: DenPaper, from: number, to: number): void {
	paper.patch([(from + to) / 2, 48], [(to - from) / 2, 48], (_, __, [x, y]) => {
		let cell = Math.floor((x + Math.sin(x) * 1.5) / 13);
		let long = 26 + grain(cell, 4, 14) * 50;
		let across = Math.abs((x % 13) - 6) / 6.5;
		let end = 30 + long * (1 - across * across);
		if (y > end || y < 38) return null;
		if (y > end - 2) return ["#e8f4ff", 1];
		if (across > 0.75) return ["#4c74bc", 1];
		return x % 13 < 5 ? ["#c4dcfc", 1] : ["#84a8e4", 1];
	});
}

/** The pillar of the den: a standing stone with a serpent of runes that glows. */
function drawStone(): string[] {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let half = 11 - (y < 14 ? ((14 - y) ** 2 / 196) * 8 : 0);
			let across = x - 15.5 + (y < 30 ? 1 : 0);
			if (y < 3 || y > 61 || Math.abs(across) > half) return null;
			if (Math.abs(across) > half - 1 || y === 3 || y === 61) return "0";
			if (y < 12 + Math.sin(x) * 2 || y > 57) return "w";
			let snake = Math.abs(across - Math.sin(y * 0.24) * 5);
			if (y > 16 && y < 54) {
				if (snake < 1.2) return "g";
				if (snake < 2.4) return "d";
			}
			if (across < -7) return "a";
			return across < 5 ? "b" : "c";
		})
		.grid();
}

/** The den of Lindorm. */
export const LINDORM_DEN: DenLook = {
	paint(paper) {
		paper.onFloor();
		for (let bends of TRACKS) press(paper, curve(bends), 19);
		carveRing(paper);
		shed(
			paper,
			curve([
				[44, 524],
				[150, 470],
				[250, 560],
				[392, 512],
			]),
			17,
		);
		shed(
			paper,
			curve([
				[920, 196],
				[820, 240],
				[760, 150],
				[650, 176],
			]),
			14,
		);
		paper.onWall();
		hangIce(paper, 292, 416);
		hangIce(paper, 572, 782);
	},
	pillar: drawStone,
	palette: {
		0: "#0c1230",
		a: "#8c9ccc",
		b: "#5c6ca4",
		c: "#3c4880",
		d: "#24305c",
		g: "#8ce4ff",
		w: "#e4eeff",
	},
};
