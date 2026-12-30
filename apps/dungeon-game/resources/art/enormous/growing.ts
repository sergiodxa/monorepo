/**
 * The enormous things that grew: the ribs and the shell of the caves, now stone, and the root and the braid of the
 * forest. All but the shell go on for as long as the wall they are on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain, TILE } from "../sketch";

import type { Relief } from "./shading";

import { carve, isCrack, materialOf, round } from "./shading";

/** A whole turn. */
const TURN = Math.PI * 2;

/** How far the drawing of something that goes on repeats, in pixels. */
const PERIOD = TILE * 8;

/** A wave that ends a drawing as it began it. */
function wave(x: number, times: number, shift = 0): number {
	return Math.sin((x / PERIOD) * TURN * times + shift);
}

/** The ribs: how far apart, how thick at the foot, and how much they lean as they rise. */
const RIB = { every: PERIOD / 3, thick: 22, lean: 40 } as const;

/** The light of a rib, which rises from the floor and curves over the room. */
const ribs: Relief = (x, y) => {
	let rise = (TILE * 3 - y) / (TILE * 3);
	let near = Math.floor(x / RIB.every) * RIB.every;
	for (let start of [near - RIB.every, near, near + RIB.every]) {
		let middle = start + 34 + RIB.lean * rise ** 2.1;
		let half = RIB.thick - rise * 7 + (y > 86 ? (y - 86) * 0.5 : 0);
		let across = (x - middle) / half;
		if (Math.abs(across) >= 1) continue;
		let pores = grain(x >> 1, y >> 2, 21) > 0.93 ? 0.2 : 0;
		let seam = Math.abs(across - 0.38) < 0.06 ? 0.16 : 0;
		return round(across, 1.05) - pores - seam - (isCrack(x, y, 31) ? 0.45 : 0) - (y > 88 ? 0.2 : 0);
	}
	return null;
};

/** Where the shell turns around, and how fast it opens. */
const SHELL = { x: 150, y: 44, first: 5, grows: 0.182, most: 138 } as const;

/** The light of the shell, whose turns are wider and wider until the wall ends. */
const shell: Relief = (x, y) => {
	let [across, down] = [x - SHELL.x, y - SHELL.y];
	let far = Math.hypot(across, down * 1.12);
	if (far > SHELL.most) return null;
	let angle = Math.atan2(down, across);
	let turns = Math.log(Math.max(1, far) / SHELL.first) / (SHELL.grows * TURN) - angle / TURN;
	let within = turns - Math.floor(turns);
	if (far < SHELL.first) return 0.7;
	if (within < 0.07) return 0.02;
	let ridge = Math.sin(angle * (far > 72 ? 44 : 20) + far * 0.05) * 0.12 * Math.min(1, far / 30);
	let facing = -down / Math.max(1, far);
	let side = (within - 0.5) * 2;
	return (
		0.62 - side * side * 0.42 + side * facing * 0.26 + ridge - (isCrack(x, y, 83, 74) ? 0.4 : 0)
	);
};

/** The smaller roots that leave the great one: where from, how far each way, and how thick. */
const ROOTLETS = [
	{ x: 30, y: 62, across: 34, down: 34, thick: 8 },
	{ x: 118, y: 66, across: -30, down: 30, thick: 7 },
	{ x: 176, y: 40, across: 40, down: -30, thick: 9 },
	{ x: 214, y: 66, across: 26, down: 30, thick: 6 },
] as const;

/** The light of the thin roots, over the great one where they leave it. */
function rootlets(x: number, y: number): number | null {
	for (let { across, down, thick, x: from, y: start } of ROOTLETS) {
		let share = (y - start) / down;
		if (share < 0 || share > 1) continue;
		let middle = from + across * (share + Math.sin(share * 5) * 0.12);
		let half = thick * (1 - share * 0.75);
		let off = (x - middle) / half;
		if (Math.abs(off) < 1) return round(off, 1.1) - 0.1;
	}
	return null;
}

/** The light of the root, as thick as the wall is tall. */
const root: Relief = (x, y) => {
	let middle = 53 + wave(x, 1) * 6 + wave(x, 3, 1.2) * 2.5;
	let half = 29 + wave(x, 2, 0.6) * 4;
	let across = (y - middle) / half;
	let thin = rootlets(x, y);
	if (thin !== null && (Math.abs(across) >= 0.8 || down(x, y))) return thin;
	if (Math.abs(across) >= 1) return thin;
	let fiber = across * 5.2 + wave(x, 2, 1) * 0.55 + wave(x, 5) * 0.2;
	let depth = Math.abs(fiber - Math.round(fiber));
	let bark = depth < 0.1 && grain(x >> 4, Math.round(fiber), 47) > 0.22 ? 0.34 : 0;
	let shine = depth > 0.34 ? 0.07 : 0;
	let knot = Math.hypot((x - 86) / 17, (y - middle + 6) / 10);
	if (knot < 1) return knot < 0.35 ? 0.08 : 0.3 + (Math.sin(knot * 16) + 1) * 0.17;
	return round(across, 1.05) - bark + shine - 0.06;
};

/** Whether a thin root is over the great one at a point, which happens only where it leaves it. */
function down(x: number, y: number): boolean {
	return ROOTLETS.some(({ x: from, y: start }) => Math.hypot(x - from, y - start) < 9);
}

/** The braid: how far its three strands go up and down, and how thick each is. */
const BRAID = { middle: 52, sways: 19, half: 18, crosses: 2 } as const;

/** The light of the braid, of three strands of fine roots that go over and under each other. */
const braid: Relief = (x, y) => {
	let top: { over: number; light: number } | null = null;
	for (let strand of [0, 1, 2]) {
		let turn = (x / PERIOD) * TURN * BRAID.crosses + (strand * TURN) / 3;
		let slope = Math.cos(turn);
		let across =
			(y - BRAID.middle - Math.sin(turn) * BRAID.sways) / (BRAID.half - Math.abs(slope) * 2);
		if (Math.abs(across) >= 1) continue;
		let over = Math.sin(turn * 2) + (1 - across * across) * 0.35;
		if (top !== null && top.over > over) continue;
		let fiber = across * 5 + Math.sin(turn * 3 + strand) * 0.25;
		let hair = Math.abs(fiber - Math.round(fiber)) < 0.17 ? 0.2 : 0;
		let edge = Math.abs(across) > 0.86 ? 0.45 : 0;
		top = { over, light: round(across, 1) - hair - edge - (over < -0.2 ? 0.2 : 0) };
	}
	return top?.light ?? null;
};

/** The colors of old bone, of wood, and of the fine roots of the braid. */
const COLORS = {
	bone: ["#33283a", "#5c4a50", "#8a7466", "#b39c7c", "#d8c49a", "#f0e4c0"],
	stone: ["#2b2a3a", "#4a465a", "#6f6674", "#988a86", "#c0ae9a", "#e2d4b4"],
	wood: ["#24161f", "#412a27", "#61402e", "#835a38", "#a87a48", "#cca060"],
	hair: ["#281a1c", "#452e20", "#694829", "#8c6836", "#ae8a4c", "#d0b272"],
} as const;

/** What grew, ready to cut in tiles. */
export const GROWN = {
	ribs: { draw: () => carve(8, ribs, true), palette: materialOf(COLORS.bone) },
	shell: { draw: () => carve(9, shell), palette: materialOf(COLORS.stone) },
	root: { draw: () => carve(8, root, true), palette: materialOf(COLORS.wood) },
	braid: { draw: () => carve(8, braid, true), palette: materialOf(COLORS.hair) },
} as const;
