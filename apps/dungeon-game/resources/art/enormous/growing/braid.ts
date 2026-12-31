/**
 * A braid of three strands of fine roots. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous, Relief } from "../shading";

import { carve, materialOf, round } from "../shading";

import { PERIOD, TURN } from "./measures";

/** The braid: how far its three strands go up and down, and how thick each is. */
const BRAID = { middle: 52, sways: 19, half: 18, crosses: 2 } as const;

/** The light of the braid, of three strands of fine roots that go over and under each other. */
const braidAt: Relief = (x, y) => {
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

/** A braid of three strands of fine roots. */
export const braid: Enormous = {
	draw: () => carve(8, braidAt, true),
	palette: materialOf(["#281a1c", "#452e20", "#694829", "#8c6836", "#ae8a4c", "#d0b272"]),
};
