/**
 * The slab the Cyclops tears out of the floor, as it turns through the air: the same three faces it has over the
 * head of the Cyclops, so what it threw is what it held.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";
import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { flat } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of the paving, the same as over its head. */
const PAVING: Palette = {
	o: "#1d1626",
	r: "#e8dcc0",
	R: "#b0a490",
	U: "#787068",
};

/** The corners of its front from its middle: straight where it was paving, broken where it was torn. */
const CORNERS: ReadonlyArray<Point> = [
	[-14, -5],
	[14, -5],
	[13, 4],
	[5.6, 7],
	[-4.2, 4],
	[-13, 6],
];

/** How far its back is from its front, up and to the right. */
const DEPTH: Point = [3, -5];

/** A corner after some quarter turns. */
function turned([x, y]: Point, turns: number): Point {
	return (
		[
			[x, y],
			[-y, x],
			[-x, -y],
			[y, -x],
		] as const
	)[turns % 4]!;
}

/** The faces between its front and its back: the ones that look up take the light, and the rest are in shade. */
function sidesOf(corners: ReadonlyArray<Point>): Shape[] {
	let [across, up] = DEPTH;
	let back = ([x, y]: Point): Point => [x + across, y + up];
	return corners
		.map((from, index) => ({ from, to: corners[(index + 1) % corners.length]! }))
		.sort((one, other) => one.to[0] - one.from[0] - (other.to[0] - other.from[0]))
		.map(({ from, to }) =>
			flat(
				[from, to, back(to), back(from)],
				to[0] - from[0] > Math.abs(to[1] - from[1]) ? "r" : "U",
			),
		);
}

/** The effects of the Cyclops. */
export const COMMON_CYCLOPS_EFFECTS: StyleEffects = {
	/** It turns a quarter at a time, always lit from above. */
	"fortress/common-cyclops-stone": animate(
		{ width: 40, height: 40, anchor: [20, 20], frames: 4, rate: 9, loops: true },
		PAVING,
		(effect, frame) => {
			let corners = CORNERS.map((corner): Point => {
				let [x, y] = turned(corner, frame);
				return [x - 1.5, y + 2.5];
			});
			effect.draw(...sidesOf(corners), flat(corners, "R"));
		},
	),
};
