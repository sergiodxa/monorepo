/**
 * The wolf nature calls, of the build of the ones in the caves. Part of the beasts of the grove.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { drawWolf } from "../beast/draw-wolf";
import { WOLVES } from "../beast/wolves";

import { coatOf } from "./coat-of";
import { drawGarland } from "./draw-garland";

/** Where the neck of the wolf is, which goes down and forward with it. */
function garlandOfWolf({ sink, thrust, view }: Moment): { joints: Point[]; flower: Point } {
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	if (view === "down") {
		let y = 24.5 + sink * 0.6 + crouch * 2.4 + leap * 3;
		return {
			joints: [
				[14.5, y - 3],
				[18, y + 1.4],
				[22, y + 2.6],
				[26, y + 1.4],
				[29.5, y - 3],
			],
			flower: [26.5, y + 1],
		};
	}
	if (view === "up") {
		let y = 15 + sink + crouch * 2 - leap * 2.6;
		return {
			joints: [
				[15, y - 1],
				[18.5, y + 1.6],
				[22, y + 2.2],
				[25.5, y + 1.6],
				[29, y - 1],
			],
			flower: [18, y + 1.2],
		};
	}
	let [x, y] = [25 + leap * 2 - crouch * 2.4, 17 + sink - leap * 2.6 + crouch * 2.6];
	return {
		joints: [
			[x - 2, y - 6.4],
			[x - 1, y - 2],
			[x + 1.4, y + 2.4],
			[x + 4.6, y + 5],
		],
		flower: [x + 0.4, y + 0.6],
	};
}

/** The wolf nature calls, of the build of the ones in the caves. */
export const groveWolf: CreatureDrawing = {
	...WOLVES,
	draw: (moment) => {
		let figure = drawWolf(moment, false);
		let { flower, joints } = garlandOfWolf(moment);
		drawGarland(figure, joints, flower);
		return figure;
	},
	palettes: coatOf({
		a: "#e0ac74",
		b: "#a87048",
		c: "#68402c",
		d: "#fff0d8",
		r: "#d85858",
	}),
};
