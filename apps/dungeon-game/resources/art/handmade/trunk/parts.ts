/**
 * The bark of the tree, with what grows on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material, Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, ball, disc, lightOn, worked } from "../sculpture";

/** What the tree is made of, and what lives on it. */
export const MATERIALS = {
	bark: ["#1e1411", "#36231a", "#523626", "#704d34", "#926a46", "#bb9062"],
	heart: ["#4a2c1a", "#754a28", "#a06c3a", "#c79252", "#e2b878", "#f6dda8"],
	dark: ["#0a0709", "#0f0a0c", "#150e10", "#1b1214", "#231718", "#2c1d1c"],
	moss: ["#16301f", "#23482a", "#366535", "#528540", "#78a650", "#a8ca6c"],
	shelf: ["#4a2216", "#7a3a1e", "#a85a2a", "#cf8440", "#ecb466", "#fbe0a0"],
} as const satisfies Record<string, Material>;

/** Bark with its ridges, which run along the trunk. */
export function barked(relief: Relief, isLying: boolean): Relief {
	return worked(relief, (x, y, light) => {
		let [along, across] = isLying ? [x, y] : [y, x];
		let ridge = Math.sin(across * 0.75 + Math.sin(along * 0.05 + across * 0.3) * 1.6);
		let knot = grain(along >> 4, across >> 2, 14) > 0.82 ? 0.14 : 0;
		return light * 0.86 + ridge * 0.11 - knot;
	});
}

/** The rings of a cut or broken trunk, from its middle. */
export function rings(x: number, y: number, wide: number, high: number): Relief {
	return worked(disc({ x, y }, wide, high, 0.7), (px, py) => {
		let far = Math.hypot((px - x) / wide, (py - y) / high);
		return 0.62 + Math.sin(far * 26 + grain(px >> 3, py >> 3, 4) * 1.4) * 0.17 - far * 0.1;
	});
}

/** Leaves cushions of moss by the middle and the size of each. */
export function addMoss(
	drawing: Sculpture,
	tufts: ReadonlyArray<readonly [number, number, number, number]>,
): void {
	for (let [cx, cy, wide, high] of tufts) {
		drawing.add(
			"moss",
			(x, y) => {
				let [across, down] = [(x - cx) / wide, (y - cy) / high];
				let far = Math.hypot(across, down) + (grain(x >> 1, y >> 1, 15) - 0.5) * 0.45;
				if (far >= 1) return null;
				return lightOn(across * 0.7, down * 0.7) - (grain(x >> 1, y >> 1, 16) > 0.7 ? 0.2 : 0);
			},
			false,
		);
	}
}

/** Leaves the mushrooms that grow flat on bark, one over another. */
export function addShelves(
	drawing: Sculpture,
	shelves: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [x, y, size] of shelves) {
		let shelf = ball({ x, y }, size, size * 0.5);
		drawing.add(
			"shelf",
			worked(
				shelf,
				(px, py, light) => light + (Math.hypot(px - x, (py - y) * 2) > size * 0.72 ? 0.2 : -0.08),
			),
		);
	}
}
