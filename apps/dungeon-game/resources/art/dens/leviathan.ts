/**
 * The den of Leviathan: the bottom of a sea that is gone. The bones of a whale lie in the sand, the wreck of a ship leans
 * on the wall, and all of its floor is dry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain, Sketch, TILE } from "../sketch";

import type { DenPaper, Spot } from "./brush";

import { curve, SIZE } from "./brush";

import type { DenLook } from "./index";

/** The colors of bone, from its light to its outline. */
const BONE = { light: "#ece0d0", body: "#b8a4a8", shadow: "#786888", edge: "#201636" } as const;

/** The colors of the wood of the wreck. */
const WOOD = { light: "#9a7468", body: "#6c4a54", shadow: "#442e44", edge: "#1a1028" } as const;

/** What the sea left on the sand: a shell and a star, by keys of their colors. */
const SHELL = [
	"....000....",
	"..00aba00..",
	".0ababab b0".replace(" ", ""),
	"0abababab0.",
	"0bababab0..",
	".0bbabb0...",
	"..0bbb0....",
	"...000.....",
];
const STAR = [
	".....00.....",
	"....0cc0....",
	"....0cd0....",
	"00000cd00000",
	"0cccccdcccd0",
	".00ccccdd00.",
	"..0cccddd0..",
	"..0ccd0cd0..",
	".0cd00.0cd0.",
	".000....000.",
];
const LEFT = { 0: "#241640", a: "#f0c8b8", b: "#b87c94", c: "#e08c6c", d: "#a4506c" };

/** Where each of them lies. */
const THINGS: ReadonlyArray<readonly [Spot, "shell" | "star"]> = [
	[[92, 250], "star"],
	[[318, 486], "shell"],
	[[604, 156], "shell"],
	[[868, 498], "star"],
	[[402, 132], "star"],
	[[690, 504], "shell"],
	[[60, 420], "shell"],
	[[886, 330], "shell"],
];

/** Spreads dry sand over the whole floor, pale and in low dunes, with short ripples on them. */
function spreadSand(paper: DenPaper): void {
	let half: Spot = [SIZE.width / 2, SIZE.height / 2];
	paper.patch(half, half, (_, __, [x, y]) => {
		let dune = Math.sin(x * 0.013 + y * 0.021) + Math.sin(x * 0.024 - y * 0.017 + 2);
		let speck = grain(x, y, 19);
		if (speck > 0.985) return ["#d8b890", 0.85];
		if (speck < 0.012) return ["#4c3444", 0.8];
		let place = (y + Math.sin(x * 0.05) * 5 + dune * 7) / 15;
		let within = place - Math.floor(place);
		let isRippled = grain((x + Math.floor(place) * 23) >> 6, Math.floor(place), 12) < 0.3;
		if (isRippled && within < 0.13) return ["#b89478", 0.8];
		if (isRippled && within < 0.26) return ["#5c4048", 0.85];
		if (dune > 0.75) return ["#927060", 0.82];
		return dune > -0.6 ? ["#7e5e58", 0.82] : ["#6c4e52", 0.82];
	});
}

/** Lays a long bone along a curve, thicker where it starts. */
function layBone(paper: DenPaper, points: ReadonlyArray<Spot>, thick: number): void {
	paper.trail(points, thick + 6, ({ off, share }) => {
		let half = thick * (1 - share * 0.72);
		if (Math.abs(off) > half) return off > 0 && off < half + 5 ? ["#0c0624", 0.4] : null;
		if (Math.abs(off) > half - 1.2) return [BONE.edge, 1];
		if (off < -half * 0.3) return [BONE.light, 1];
		return [off < half * 0.4 ? BONE.body : BONE.shadow, 1];
	});
}

/** Lays the bones of the whale on one side of the room: its spine and a rib on each side of every joint. */
function layWhale(paper: DenPaper): void {
	for (let index = 0; index < 5; index++) {
		let [x, y] = [104 + index * 46, 520 - index * 9];
		let long = 74 - Math.abs(index - 1.5) * 9;
		layBone(
			paper,
			curve([
				[x, y],
				[x - 10, y - long * 0.5],
				[x + 4, y - long],
				[x + 30, y - long - 8],
			]),
			7,
		);
	}
	for (let index = 0; index < 12; index++) {
		let at: Spot = [78 + index * 22, 526 - index * 4.4];
		let size = 10 - index * 0.4;
		paper.patch(at, [11, 11], (across, down) => {
			let away = Math.max(Math.abs(across) * 1.15, Math.abs(down));
			if (away > size) return null;
			if (away > size - 1.4) return [BONE.edge, 1];
			return [down < -2 ? BONE.light : BONE.body, 1];
		});
	}
}

/** Lays an anchor half in the sand. */
function layAnchor(paper: DenPaper, [x, y]: Spot): void {
	let ink = (off: number, half: number) => {
		if (Math.abs(off) > half) return off > 0 && off < half + 4 ? (["#0c0624", 0.4] as const) : null;
		if (Math.abs(off) > half - 1.3) return ["#160e28", 1] as const;
		return [off < 0 ? "#8c9cb0" : "#566480", 1] as const;
	};
	paper.trail(
		curve([
			[x - 44, y + 4],
			[x - 34, y + 48],
			[x + 34, y + 48],
			[x + 44, y + 4],
		]),
		11,
		({ off, share }) => ink(off, 6 - Math.abs(share - 0.5) * 4),
	);
	paper.trail(
		[
			[x, y - 56],
			[x, y + 36],
		],
		10,
		({ off }) => ink(-off, 5),
	);
	paper.trail(
		[
			[x - 24, y - 38],
			[x + 24, y - 38],
		],
		8,
		({ off }) => ink(off, 4),
	);
	paper.patch([x, y - 66], [12, 12], (across, down) => {
		let away = Math.hypot(across, down);
		if (away > 11 || away < 5) return null;
		return away > 9.6 || away < 6.4 ? ["#160e28", 1] : ["#8c9cb0", 1];
	});
}

/** Leans the bow of a ship on the far wall, with its planks open. */
function leanWreck(paper: DenPaper): void {
	let [left, right] = [572, 780];
	paper.patch([(left + right) / 2, 62], [(right - left) / 2, 36], (_, __, [x, y]) => {
		let share = (x - left) / (right - left);
		let top =
			34 +
			Math.round(Math.sin(share * 3.1) * 14) +
			Math.floor(grain(x >> 3, 1, 8) * 7) * (share > 0.6 ? 2 : 0);
		if (y < top || y > 95) return null;
		let plank = (y - top * 0.55) / 11;
		let within = plank - Math.floor(plank);
		let isGone = grain((x - Math.floor(plank) * 17) >> 5, Math.floor(plank), 30) < 0.17;
		if (y < top + 2 || within < 0.13) return [WOOD.edge, 1];
		if (isGone) return ["#0c0620", 1];
		if (x % 52 < 5) return [WOOD.shadow, 1];
		if (within < 0.32) return [WOOD.light, 1];
		return [grain(x >> 2, Math.floor(plank), 31) > 0.82 ? WOOD.shadow : WOOD.body, 1];
	});
	paper.patch([628, 66], [11, 11], (across, down) => {
		let away = Math.hypot(across, down);
		if (away > 10.5) return null;
		if (away > 9.4 || (away < 7 && away > 6)) return [WOOD.edge, 1];
		return away > 7 ? ["#c89c58", 1] : ["#120a28", 1];
	});
}

/** The pillar of the den: a column of coral. */
function drawCoral(): string[] {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let turn = Math.sin(y * 0.42) * 2.4;
			let trunk =
				Math.abs(x - 15.5 - turn * 0.6) < 6 + (y > 50 ? (y - 50) * 0.5 : 0) + Math.sin(y * 0.9);
			let arm = (from: number, side: number) => {
				let rise = from - y;
				let middle = 15.5 + side * (4 + Math.min(8, Math.max(0, 16 - rise)));
				return rise > 0 && rise < 20 && Math.abs(x - middle + side * (rise < 16 ? 0 : 1)) < 3;
			};
			let isIn = (trunk && y > 3) || arm(26, -1) || arm(38, 1) || arm(18, 1);
			return isIn && y < 62 ? "b" : null;
		})
		.grid();
}

/** Gives a shape of one key its outline and its light from the left. */
function shade(grid: ReadonlyArray<string>): string[] {
	let at = (x: number, y: number) => (grid[y]?.[x] ?? ".") !== ".";
	return grid.map((line, y) =>
		Array.from(line, (key, x) => {
			if (key === ".") return ".";
			if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) return "0";
			if (!at(x - 3, y)) return "a";
			if (!at(x + 4, y)) return "c";
			return grain(x >> 1, y >> 1, 40) > 0.84 ? "a" : "b";
		}).join(""),
	);
}

/** The den of Leviathan. */
export const LEVIATHAN_DEN: DenLook = {
	paint(paper) {
		spreadSand(paper.onFloor());
		layWhale(paper);
		layAnchor(paper, [838, 226]);
		for (let [at, thing] of THINGS) paper.stamp(thing === "star" ? STAR : SHELL, LEFT, at);
		leanWreck(paper.onWall());
	},
	pillar: () => shade(drawCoral()),
	palette: { 0: "#201636", a: "#ffb8a0", b: "#e0707c", c: "#983c68" },
};
