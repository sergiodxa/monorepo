/**
 * The mounts other than horses, put together from solids for one moment of their walk. They face +x with
 * their feet on the ground, before a figure is made as small as people are on the map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pose } from "./figure";
import type { Figure, Point, Solid } from "./look";

type Mount = NonNullable<Figure["mount"]>;

/** Where a knee or an elbow is, when the ends of a limb are known. It bends toward `way`. */
export function jointOf(from: Point, to: Point, [one, two]: [number, number], way: Point): Point {
	let line: Point = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
	let far = Math.max(0.001, Math.hypot(...line));
	let reach = Math.min(far, (one + two) * 0.999);
	let along = (one * one - two * two + reach * reach) / (2 * reach);
	let out = Math.sqrt(Math.max(0, one * one - along * along));
	let axis: Point = [line[0] / far, line[1] / far, line[2] / far];
	let agrees = axis[0] * way[0] + axis[1] * way[1] + axis[2] * way[2];
	let side: Point = [
		way[0] - axis[0] * agrees,
		way[1] - axis[1] * agrees,
		way[2] - axis[2] * agrees,
	];
	let size = Math.hypot(...side) || 1;
	return [
		from[0] + axis[0] * along + (side[0] / size) * out,
		from[1] + axis[1] * along + (side[1] / size) * out,
		from[2] + axis[2] * along + (side[2] / size) * out,
	];
}

/** A leg: where it starts, its side, and its part of the round. */
type Leg = readonly [x: number, side: number, phase: number];

/** How thick a leg is at its hip, its knee and its foot. */
type Thickness = [hip: number, knee: number, foot: number];

/** Four legs that take their steps, each pair half a round from the other. */
function legsAt(
	legs: readonly Leg[],
	{ action, at }: Pose,
	{
		color,
		stride,
		tall,
		thick,
		wide,
	}: {
		color: string;
		stride: number;
		tall: number;
		thick: Thickness;
		wide: number;
	},
): Solid[] {
	let isMoving = action === "walk";
	return legs.flatMap(([x, side, phase]): Solid[] => {
		let round = at * Math.PI * 2 + phase;
		let raise = isMoving ? Math.max(0, Math.cos(round)) * 0.1 : 0;
		let hip: Point = [x, side * wide, tall];
		let foot: Point = [
			x + (isMoving ? Math.sin(round) * stride : side * 0.02),
			side * wide,
			0.05 + raise,
		];
		let knee = jointOf(hip, foot, [tall * 0.5, tall * 0.48], [x < 0 ? -1 : 1, 0, 0]);
		return [
			{ limb: [...hip, ...knee, thick[0]], end: thick[1], color, material: "plain" },
			{ limb: [...knee, ...foot, thick[1]], end: thick[2], color, material: "plain" },
			{ tube: [foot[0] + 0.01, foot[1], foot[2] - 0.05, thick[2] * 1.45, 0.05], color: "#4a3a2c" },
		];
	});
}

/** A camel with one hump, under a saddle cloth with tassels. */
export function camelAt({ cloth = "team", color, mane = "#8a6538" }: Mount, pose: Pose): Solid[] {
	let turn = pose.at * Math.PI * 2;
	let isMoving = pose.action === "walk";
	let up = isMoving ? Math.abs(Math.sin(turn)) * 0.04 : 0;
	let nod = isMoving ? Math.sin(turn) * 0.03 : 0;
	let coat = { color, material: "plain" } as const;
	let wool = { color: mane, material: "wool" } as const;
	let blanket = { color: cloth, material: "wool" } as const;
	let legs = [
		[0.21, 1, 0],
		[0.21, -1, Math.PI],
		[-0.27, 1, 0.5],
		[-0.27, -1, Math.PI + 0.5],
	] as const;
	return [
		{ ball: [-0.03, 0, 0.7 + up, 0.165], stretch: [1.75, 0.9, 0.98], ...coat },
		{ ball: [-0.06, 0, 0.85 + up, 0.15], stretch: [1.05, 0.72, 1.05], ...coat },
		{ ball: [-0.06, 0, 0.97 + up, 0.06], ...wool },
		/** The neck goes down before it goes up. */
		{ limb: [0.2, 0, 0.72 + up, 0.42, 0, 0.72 + up, 0.1], end: 0.075, ...coat },
		{ limb: [0.42, 0, 0.72 + up, 0.53, 0, 1.12 + up - nod, 0.075], end: 0.052, ...coat },
		{ limb: [0.36, 0, 0.64 + up, 0.5, 0, 0.8 + up, 0.05], end: 0.04, ...wool },
		{ limb: [0.52, 0, 1.15 + up - nod, 0.69, 0, 1.08 + up - nod, 0.058], end: 0.042, ...coat },
		{ ball: [0.7, 0, 1.065 + up - nod, 0.04], color: mane },
		...[1, -1].flatMap((side): Solid[] => [
			{ ball: [0.49, side * 0.05, 1.2 + up - nod, 0.02], ...coat },
			{ ball: [0.59, side * 0.045, 1.16 + up - nod, 0.012], color: "#1c1410" },
			{
				limb: [0.63, side * 0.045, 1.09 + up - nod, 0.14, side * 0.1, 0.94 + up, 0.008],
				color: "#a8322c",
			},
		]),
		{ limb: [-0.32, 0, 0.74 + up, -0.38, 0, 0.42 + up, 0.022], end: 0.03, ...wool },
		...legsAt(legs, pose, {
			color,
			stride: 0.2,
			tall: 0.62 + up,
			thick: [0.07, 0.036, 0.03],
			wide: 0.085,
		}),
		{
			drape: [-0.05, 0, 0.93 + up],
			rings: [
				[-0.32, 0.172],
				[-0.2, 0.17],
				[-0.06, 0.14],
				[0.03, 0.05],
			],
			folds: 12,
			stretch: [1.15, 0.98, 1],
			...blanket,
		},
		{
			drape: [-0.05, 0, 0.93 + up],
			rings: [
				[-0.35, 0.177],
				[-0.29, 0.176],
			],
			folds: 12,
			stretch: [1.16, 0.99, 1],
			color: "#d8b354",
			material: "wool",
		},
		{
			ball: [-0.05, 0, 0.97 + up, 0.085],
			stretch: [1.3, 1, 0.5],
			color: "#4a2f1c",
			material: "leather",
		},
	];
}

/** An elephant with its tusks bound in metal and a box on its back for who fights from it. */
export function elephantAt({ cloth = "team", color }: Mount, pose: Pose): Solid[] {
	let turn = pose.at * Math.PI * 2;
	let isMoving = pose.action === "walk";
	let up = isMoving ? Math.abs(Math.sin(turn)) * 0.03 : 0;
	let sway = isMoving ? Math.sin(turn) * 0.05 : 0;
	/** It strikes with its tusks: the head goes down and comes up. */
	let toss = pose.action === "act" ? Math.sin(pose.at * Math.PI) * 0.12 : 0;
	let hide = { color, material: "rock" } as const;
	let blanket = { color: cloth, material: "wool" } as const;
	let wood = { color: "#80592f", material: "planks" } as const;
	let ivory = { color: "#efe6cf" } as const;
	let legs = [
		[0.27, 1, 0],
		[0.27, -1, Math.PI],
		[-0.4, 1, 0.6],
		[-0.4, -1, Math.PI + 0.6],
	] as const;
	let head: Point = [0.62 + toss * 0.4, 0, 1 + up - toss * 0.5];
	let [hx, , hz] = head;
	return [
		{ ball: [-0.06, 0, 0.78 + up, 0.33], stretch: [1.55, 0.98, 1], ...hide },
		{ ball: [0.24, 0, 0.84 + up, 0.29], stretch: [1, 0.95, 1.05], ...hide },
		{ ball: [...head, 0.215], stretch: [0.95, 0.88, 1.08], ...hide },
		{ ball: [hx - 0.02, 0, hz + 0.13, 0.13], stretch: [1, 1.15, 0.85], ...hide },
		/** The trunk, thinner toward its curl. */
		{ limb: [hx + 0.14, 0, hz - 0.03, hx + 0.27, 0, hz - 0.32, 0.105], end: 0.075, ...hide },
		{
			limb: [hx + 0.27, 0, hz - 0.32, hx + 0.28 + sway, 0, hz - 0.62, 0.075],
			end: 0.05,
			...hide,
		},
		{
			limb: [hx + 0.28 + sway, 0, hz - 0.62, hx + 0.38 + sway, 0, hz - 0.68, 0.05],
			end: 0.036,
			...hide,
		},
		...[1, -1].flatMap((side): Solid[] => [
			{ ball: [hx - 0.13, side * 0.25, hz - 0.02, 0.2], stretch: [0.72, 0.24, 1.15], ...hide },
			{ ball: [hx + 0.14, side * 0.145, hz + 0.05, 0.022], color: "#1c1410" },
			{
				limb: [hx + 0.13, side * 0.1, hz - 0.18, hx + 0.33, side * 0.14, hz - 0.27, 0.036],
				end: 0.028,
				...ivory,
			},
			{
				limb: [hx + 0.33, side * 0.14, hz - 0.27, hx + 0.5, side * 0.12, hz - 0.18, 0.028],
				end: 0.008,
				...ivory,
			},
			{
				limb: [hx + 0.24, side * 0.122, hz - 0.23, hx + 0.27, side * 0.128, hz - 0.245, 0.041],
				color: "#d8b354",
				material: "gold",
			},
		]),
		{ limb: [-0.55, 0, 0.86 + up, -0.62, 0, 0.45 + up, 0.03], end: 0.02, ...hide },
		...legsAt(legs, pose, {
			color,
			stride: 0.15,
			tall: 0.6 + up,
			thick: [0.15, 0.115, 0.1],
			wide: 0.18,
		}),
		{
			drape: [-0.08, 0, 1.12 + up],
			rings: [
				[-0.56, 0.352],
				[-0.4, 0.35],
				[-0.2, 0.32],
				[-0.02, 0.18],
				[0.02, 0.02],
			],
			folds: 18,
			stretch: [1.22, 0.98, 1],
			...blanket,
		},
		{
			drape: [-0.08, 0, 1.12 + up],
			rings: [
				[-0.6, 0.357],
				[-0.5, 0.356],
			],
			folds: 18,
			stretch: [1.23, 0.99, 1],
			color: "#d8b354",
			material: "wool",
		},
		/** A cover for its brow. */
		{ ball: [hx + 0.05, 0, hz + 0.08, 0.17], stretch: [0.98, 0.7, 0.98], ...blanket },
		{ ball: [hx + 0.2, 0, hz + 0.1, 0.045], color: "#d8b354", material: "gold" },
		/** The box. */
		{ box: [-0.12, 0, 1.1 + up, 0.52, 0.44, 0.06], ...wood },
		{ box: [-0.12, 0.21, 1.16 + up, 0.52, 0.035, 0.2], ...wood },
		{ box: [-0.12, -0.21, 1.16 + up, 0.52, 0.035, 0.2], ...wood },
		{ box: [0.13, 0, 1.16 + up, 0.035, 0.44, 0.2], ...wood },
		{ box: [-0.37, 0, 1.16 + up, 0.035, 0.44, 0.2], ...wood },
		{ box: [-0.12, 0.235, 1.3 + up, 0.56, 0.03, 0.07], ...blanket },
		{ box: [-0.12, -0.235, 1.3 + up, 0.56, 0.03, 0.07], ...blanket },
		{ box: [0.155, 0, 1.3 + up, 0.03, 0.48, 0.07], ...blanket },
		{ box: [-0.395, 0, 1.3 + up, 0.03, 0.48, 0.07], ...blanket },
	];
}
