/**
 * The light and dust of a fight, frame by frame: an arrow's trail and its hit, the stars of a stunned
 * foe, the ring a slam sends over the floor and the flash of a finisher. All have two pixels a unit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

/** Draws a frame by asking for the key of each pixel, measured from its middle. */
function plot(
	width: number,
	height: number,
	pick: (x: number, y: number) => string | null,
): string[] {
	return Array.from({ length: height }, (_row, y) =>
		Array.from(
			{ length: width },
			(_key, x) => pick(x - (width - 1) / 2, y - (height - 1) / 2) ?? ".",
		).join(""),
	);
}

const LIGHT: Palette = { w: "#ffffff", x: "#ffe890", y: "#f0a030", z: "#a84c28" };

/** The air an arrow cuts, to draw behind one that flies to the right. */
export const ARROW_TRAIL: ReadonlyArray<Drawing> = [
	[
		"....xxxxwwwwwwww",
		"................",
		"xxxx..xxxxwwwwww",
		"................",
		"......xxxxwwwwww",
	],
	[
		"......xxxxwwwwww",
		"................",
		"..xxxxxx..wwwwww",
		"................",
		"...xxxx.wwwwwwww",
	],
].map((grid) => ({ detail: 2, grid, palette: { w: "#d6f0ffb0", x: "#d6f0ff50" } }));

/** An arrow that hits, for one that flew to the right: a spark that opens and splinters that fall. */
export const ARROW_HIT: ReadonlyArray<Drawing> = [0, 1, 2].map((step) => ({
	detail: 2,
	grid: plot(21, 21, (x, y) => {
		let far = Math.hypot(x, y);
		let isRay = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(x) - Math.abs(y))) < 1;
		if (step === 0 && far < 2.5) return "w";
		if (step === 0) return far < 6 && isRay ? "x" : null;
		if (!isRay || x > 7) return null;
		let start = step === 1 ? 4 : 7.5;
		if (far < start || far > start + (step === 1 ? 5 : 3)) return null;
		if (step === 2) return "y";
		return far < 6.5 ? "w" : "x";
	}),
	palette: LIGHT,
}));

const STAR: Grid = ["...o...", "..oxo..", "ooxwxoo", "oxwwwxo", ".oxwxo.", "oxoooxo", "oo...oo"];
const SMALL_STAR: Grid = ["..o..", ".oxo.", "oxwxo", ".oxo.", "..o.."];

/** The stars that turn over the head of a stunned foe, the near ones larger than the far ones. */
export const STUN_STARS: ReadonlyArray<Drawing> = Array.from({ length: 6 }, (_, step) => {
	let width = 38;
	let height = 18;
	let stars = [0, 1, 2]
		.map((star) => ((star + step / 6) / 3) * Math.PI * 2)
		.map((angle) => ({ x: Math.cos(angle) * 14, y: Math.sin(angle) * 5 }))
		.sort((one, other) => one.y - other.y);
	let rows = Array.from({ length: height }, () => Array.from({ length: width }, () => "."));
	for (let { x, y } of stars) {
		let grid = y < -1 ? SMALL_STAR : STAR;
		let half = grid.length / 2;
		grid.forEach((row, line) =>
			Array.from(row).forEach((key, column) => {
				let target = rows[Math.round(height / 2 + y - half) + line];
				let at = Math.round(width / 2 + x - half) + column;
				if (key !== "." && target?.[at] !== undefined) target[at] = key;
			}),
		);
	}
	return {
		detail: 2,
		grid: rows.map((row) => row.join("")),
		palette: { o: "#6c3818", x: "#ffd040", w: "#fffce0" },
	};
});

/** The ring of a slam as it widens over the floor and breaks into dust. Its middle is the blow. */
export const SLAM_RING: ReadonlyArray<Drawing> = [10, 20, 30, 38].map((radius, step) => ({
	detail: 2,
	grid: plot(80, 48, (x, y) => {
		let far = Math.hypot(x, y * 1.7);
		let turn = Math.floor(((Math.atan2(y * 1.7, x) + Math.PI) / Math.PI) * 14);
		let thick = [8, 9, 7, 3.5][step]!;
		let ragged = radius + (step === 0 ? 0 : ((turn * 7) % 3) - 1);
		if (far > ragged || far < ragged - thick) return null;
		if (step > 1 && turn % (step === 2 ? 4 : 2) === 0) return null;
		if (step === 3) return "z";
		if (far > ragged - 2) return step === 0 ? "x" : "z";
		return far > ragged - thick / 2 - 1 ? "w" : "x";
	}),
	palette: { w: "#ffffff", x: "#f0dcb0", z: "#b09878" },
}));

/** The flash of the last hit of a chain: a star that bursts, opens in a cross and thins out. */
export const FINISHER_FLASH: ReadonlyArray<Drawing> = [0, 1, 2, 3].map((step) => ({
	detail: 2,
	grid: plot(57, 57, (x, y) => {
		let [long, short, core] = (
			[
				[14, 9, 7],
				[27, 15, 8],
				[28, 11, 4],
				[28, 0, 0],
			] as const
		)[step]!;
		let far = Math.hypot(x, y);
		let straight = Math.min(Math.abs(x), Math.abs(y));
		let slanted = Math.abs(Math.abs(x) - Math.abs(y)) / Math.SQRT2;
		let ray = Math.max(
			(1 - far / long) * [5, 5, 3, 1.8][step]! - straight,
			short === 0 ? -1 : (1 - far / short) * 4 - slanted,
			core - far,
		);
		if (step === 3 && far < 12) return null;
		if (ray <= 0) return null;
		if (ray > 1.6) return "w";
		return ray > 0.8 ? "x" : "y";
	}),
	palette: LIGHT,
}));
