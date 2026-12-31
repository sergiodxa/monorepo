/**
 * The wisp of the frozen underworld. Part of the creatures of the frozen castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, curve, limb, pixels } from "../figure";
import { drawEyes } from "../human";

/** The wisp: a cold flame with a face, whose tongues sway as it moves. */
function drawWisp(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, step, thrust, view } = moment;
	let figure = new Figure(36, 40);
	let gather = Math.max(0, -thrust);
	let burst = Math.max(0, thrust);
	let size = (isHurt ? 6 : 7.5) - gather * 1.5 + burst * 1.6;
	let isOut = pose === "fall" && frame === 1;
	let [x, y] = [18, isTired ? 28 : 26];
	if (isOut) {
		figure.mark(
			ball(x - 1, 35, 4, 1.6, "c"),
			ball(x, 34, 2.4, 1.2, "b"),
			pixels(["b", "a"], x, 27),
			pixels(["b"], x - 3, 24),
		);
		return figure;
	}
	let drift = view === "side" ? -4 - burst * 4 : 0;
	let sway = (frame % 2 === 0 ? 2 : -2) - step;
	let tongues = [
		{ from: -4, tall: 11, bend: -1 + sway * 0.5 },
		{ from: 4, tall: 10, bend: 1 + sway * 0.5 },
		{ from: 0, tall: 19, bend: sway },
	];
	let flame = (scale: number, tones: string): Shape[] => [
		...tongues.map(({ bend, from, tall }) =>
			limb(
				curve([
					[x + from * scale, y],
					[x + from * scale + drift * 0.4, y - tall * scale * 0.55],
					[x + from * scale + bend + drift, y - tall * scale - gather * 3],
				]),
				size * 0.62 * scale,
				0.4,
				tones,
			),
		),
		ball(x, y, size * scale, size * scale * 0.95, tones),
	];
	figure.draw(...flame(1, "c"));
	figure.mark(...flame(0.78, "b"));
	figure.mark(ball(x, y + 1, size * 0.62, size * 0.58, "a"));
	if (view !== "up") {
		let at: Point = [x + (view === "side" ? 1 : 0), y - 2];
		drawEyes(figure, at, moment, thrust === 0 ? ["oo", "oo", "oo"] : ["oo.", "ooo", ".oo"], 1);
		if (thrust !== 0) figure.mark(pixels(["oooo", ".oo."], x - (view === "side" ? -2 : 2), y + 2));
	}
	let spark = (dx: number, dy: number): Shape => pixels(["a"], x + dx, y + dy - (frame % 2) * 2);
	figure.mark(spark(-10, -6), spark(9, -10), spark(-7, -15));
	return figure;
}

/** The wisp of the frozen underworld. */
export const wisp: CreatureDrawing = {
	width: 36,
	height: 40,
	feet: [18, 37],
	shadow: 0.6,
	lift: 5,
	rest: null,
	draw: drawWisp,
	palettes: coatsOf(
		{ a: "#f0ffff", b: "#70d8ff", c: "#3470d0" },
		{
			strong: { a: "#ffe8d8", b: "#ff7888", c: "#a02860" },
			rare: { a: "#ffffff", b: "#90ffc8", c: "#30a080" },
		},
	),
};
