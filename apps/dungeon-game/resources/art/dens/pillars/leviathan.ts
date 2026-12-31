/**
 * The pillar of the den of Leviathan.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";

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

/** The pillar, a tile wide and two tall. */
export const LEVIATHAN_PILLAR: Bitmap = drawn(shade(drawCoral()), {
	0: "#201636",
	a: "#ffb8a0",
	b: "#e0707c",
	c: "#983c68",
});
