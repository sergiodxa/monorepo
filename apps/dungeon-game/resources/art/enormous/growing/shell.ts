/**
 * A shell coiled in the wall, larger than a room. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous, Relief } from "../shading";

import { carve, isCrack, materialOf } from "../shading";

import { TURN } from "./measures";

/** Where the shell turns around, and how fast it opens. */
const SHELL = { x: 150, y: 44, first: 5, grows: 0.182, most: 138 } as const;

/** The light of the shell, whose turns are wider and wider until the wall ends. */
const shellAt: Relief = (x, y) => {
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

/** A shell coiled in the wall, larger than a room. */
export const shell: Enormous = {
	draw: () => carve(9, shellAt),
	palette: materialOf(["#2b2a3a", "#4a465a", "#6f6674", "#988a86", "#c0ae9a", "#e2d4b4"]),
};
