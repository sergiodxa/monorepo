/**
 * The mushrooms of the hollow, drawn by one rule at any size, and the moss around them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material, Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, around, ball, boxed, disc, lightOn, plate, rod, worked } from "../sculpture";

/** What the mushrooms are made of. */
export const MATERIALS = {
	cap: ["#142a4a", "#1c4a6e", "#23718f", "#35a0ae", "#66d0c8", "#b6f4e2"],
	glow: ["#3fb0a8", "#66d6c0", "#93eed4", "#bcfae2", "#dcfff0", "#ffffff"],
	flesh: ["#3a3048", "#5e4f68", "#8b7b8c", "#b8a8ae", "#dccfca", "#f8f0e2"],
	moss: ["#16301f", "#23482a", "#366535", "#528540", "#78a650", "#a8ca6c"],
} as const satisfies Record<string, Material>;

/** The top of a cap: a dome over a flatter lower edge, by its middle on that edge. */
function dome(x: number, y: number, wide: number, high: number): Relief {
	return boxed(
		(px, py) => {
			let [across, down] = [(px - x) / wide, (py - y) / (py < y ? high : high * 0.24)];
			if (across * across + down * down >= 1) return null;
			return lightOn(across * 0.9, py < y ? down * 0.95 : 0.35 + down * 0.4);
		},
		around([{ x, y }], wide, high),
	);
}

/** The spots of a cap, each by where it is from its middle and its size, as shares of the cap. */
const SPOTS = [
	[-0.62, -0.3, 0.1],
	[-0.38, -0.66, 0.11],
	[-0.2, -0.22, 0.14],
	[0.06, -0.78, 0.1],
	[0.24, -0.44, 0.13],
	[0.56, -0.56, 0.08],
	[0.66, -0.14, 0.1],
	[-0.8, -0.02, 0.06],
	[0.4, 0, 0.07],
	[-0.46, 0.06, 0.06],
] as const;

/** Adds a mushroom of a size by the middle of the lower edge of its cap, with its foot some way under. */
export function addMushroom(
	drawing: Sculpture,
	{
		foot,
		high,
		thick,
		wide,
		x,
		y,
	}: { x: number; y: number; wide: number; high: number; thick: number; foot: number },
): void {
	let stem = rod({ x, y }, { x, y: y + foot }, thick * 0.8, thick * 1.15);
	drawing.add(
		"flesh",
		worked(
			stem,
			(px, py, light) =>
				light - (grain(px >> 1, py >> 4, 6) > 0.7 ? 0.13 : 0) + (py < y + foot * 0.45 ? 0.08 : 0),
		),
	);
	let skirt = plate(
		[
			{ x: x - thick, y: y + foot * 0.4 },
			{ x: x + thick, y: y + foot * 0.4 },
			{ x: x + thick * 1.45, y: y + foot * 0.58 },
			{ x: x - thick * 1.45, y: y + foot * 0.58 },
		],
		(px) => 0.92 - Math.abs(px - x + thick * 0.4) / thick / 2.6,
	);
	drawing.add("flesh", skirt);
	drawing.add("cap", dome(x, y, wide, high));
	let gills = disc({ x, y: y + high * 0.1 }, wide * 0.86, high * 0.17, 0.6);
	drawing.add(
		"glow",
		worked(gills, (px) =>
			Math.floor((px - x) / (3 + Math.abs(px - x) * 0.02)) % 2 === 0 ? 0.75 : 0.12,
		),
	);
	drawing.add(
		"flesh",
		worked(
			disc({ x, y: y + high * 0.16 }, thick * 0.84, high * 0.12, 0.9),
			(px) => 0.98 - Math.abs(px - x) / thick / 2,
		),
	);
	for (let [across, down, size] of SPOTS) {
		let lean = Math.sqrt(1 - across * across);
		let spot = ball(
			{ x: x + across * wide, y: y + down * high * lean },
			size * wide * lean + 1,
			size * wide * 0.72,
		);
		drawing.add(
			"glow",
			worked(spot, (_x, _y, light) => 0.3 + light * 0.75),
			wide > 40,
		);
	}
}

/** Leaves tufts of moss by the middle and the size of each. */
export function addMoss(
	drawing: Sculpture,
	tufts: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [x, y, size] of tufts) {
		let tuft = ball({ x, y }, size, size * 0.6);
		drawing.add(
			"moss",
			worked(tuft, (px, py, light) => light - (grain(px >> 1, py >> 1, 12) > 0.6 ? 0.2 : 0)),
		);
	}
}
