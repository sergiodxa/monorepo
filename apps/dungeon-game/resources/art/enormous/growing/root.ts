/**
 * A great root that goes through the wall. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous, Relief } from "../shading";

import { grain } from "../../sketch";
import { carve, materialOf, round } from "../shading";

import { PERIOD, TURN } from "./measures";

/** A wave that ends a drawing as it began it. */
function wave(x: number, times: number, shift = 0): number {
	return Math.sin((x / PERIOD) * TURN * times + shift);
}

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
const rootAt: Relief = (x, y) => {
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

/** A great root that goes through the wall. */
export const root: Enormous = {
	draw: () => carve(8, rootAt, true),
	palette: materialOf(["#24161f", "#412a27", "#61402e", "#835a38", "#a87a48", "#cca060"]),
};
