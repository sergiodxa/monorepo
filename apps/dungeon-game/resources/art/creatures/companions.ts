/**
 * The animals nature calls. All of them wear a garland of new leaves with a flower and have warm coats and
 * green eyes, so nobody takes one for the beasts of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import type { CreatureDrawing, Moment } from "./creature";
import type { Figure, Point } from "./figure";

import { drawWolf, WOLVES } from "./beast";
import { coatsOf } from "./creature";
import { ball, curve, limb } from "./figure";

/** The colors of the garland and of the eyes, the same in every animal and every coat. */
const GROVE: Palette = { g: "#c4f468", G: "#6cc444", k: "#3c8438", y: "#fff0a0", x: "#7dff8c" };

/** The four coats of an animal, which keeps its garland in all of them. */
function coatOf(common: Palette): CreatureDrawing["palettes"] {
	let kept = { ...GROVE, ...common };
	return coatsOf(kept, { strong: kept, rare: kept, "rare-strong": kept });
}

/** A garland along a line, with a leaf to each side in turn and a flower on it. */
function drawGarland(figure: Figure, joints: ReadonlyArray<Point>, flower: Point): void {
	let line = curve(joints);
	figure.draw(limb(line, 1.5, 1.5, "Gk"));
	for (let [index, [x, y]] of line.entries()) {
		if (index % 2 === 1) continue;
		let side = index % 4 === 0 ? 1 : -1;
		figure.draw(ball(x + side * 1.1, y + 0.4, 1.9, 1.5, index % 3 === 0 ? "gG" : "gGk"));
	}
	figure.draw(ball(flower[0], flower[1], 1.6, 1.6, "y"));
}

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
