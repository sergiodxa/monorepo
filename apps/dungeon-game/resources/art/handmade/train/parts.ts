/**
 * The metal of the train, with its wheels and its ore.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material, Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, ball, disc, rod, turned, worked } from "../sculpture";

/** How far the engine leans, and around which point. */
export const LEAN = { x: 128, y: 118, degrees: -5 } as const;

/** What the train is made of. */
export const MATERIALS = {
	iron: ["#1d1a26", "#33303f", "#4d4a5c", "#6b697c", "#9291a2", "#c4c4cf"],
	red: ["#2a1016", "#4c1a1e", "#742a26", "#9c4030", "#c1623e", "#e0935c"],
	brass: ["#33200f", "#5e3d18", "#8f6424", "#bd8d36", "#e2bb58", "#fbe59a"],
	wood: ["#24160f", "#3f281a", "#5d3e26", "#7d5734", "#a07746", "#c39c62"],
	ore: ["#151320", "#282538", "#3f3b55", "#5d5878", "#8a83a6", "#cfc6ea"],
	dark: ["#07060c", "#0b0912", "#100d18", "#15121f", "#1b1727", "#221d30"],
} as const satisfies Record<string, Material>;

/** Leaves rust and dents on a metal. */
export function worn(relief: Relief, salt: number): Relief {
	return worked(relief, (x, y, light) => {
		let spot = grain(x >> 2, y >> 2, salt);
		if (spot > 0.9) return light - 0.2;
		return spot < 0.05 ? light + 0.12 : light;
	});
}

/** A wheel with spokes, seen from its side. */
export function addWheel(
	drawing: Sculpture,
	x: number,
	y: number,
	radius: number,
	degrees: number = LEAN.degrees,
): void {
	let lean = (relief: Relief) => turned(relief, LEAN, degrees);
	drawing.add("iron", lean(ball({ x, y }, radius)));
	drawing.add("dark", lean(disc({ x, y }, radius - 4, radius - 4, 0.6)), false);
	for (let spoke = 0; spoke < 4; spoke++) {
		let angle = (spoke * Math.PI) / 4 + 0.3;
		let [across, down] = [Math.cos(angle) * (radius - 3), Math.sin(angle) * (radius - 3)];
		let bar = rod({ x: x - across, y: y - down }, { x: x + across, y: y + down }, 1.6);
		drawing.add("iron", lean(bar), false);
	}
	drawing.add("brass", lean(ball({ x, y }, 4.5)));
}

/** Draws a heap of ore by the middle of each piece and how large it is. */
export function addOre(
	drawing: Sculpture,
	pieces: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [x, y, size] of pieces) {
		let facet = (relief: Relief) =>
			worked(relief, (px, py, light) => light + ((px - x) * 0.6 + (py - y) < 0 ? 0.12 : -0.14));
		drawing.add("ore", facet(ball({ x, y }, size, size * 0.8)));
	}
}
