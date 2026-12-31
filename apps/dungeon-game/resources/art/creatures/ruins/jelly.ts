/**
 * The jellyfish of the flooded ruins. Part of the creatures of the ruins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, choose, limb, pixels } from "../figure";
import { drawEyes } from "../human";

/** The jellyfish: a bell that opens and closes over trailing threads. */
function drawJelly(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, step, thrust, view } = moment;
	let figure = new Figure(36, 40);
	let isOpen = pose === "attack" || (thrust === 0 && frame % 2 === 1);
	let wide = choose(10, [isHurt, 9], [isOpen, 11.5], [thrust < 0, 8.5]);
	let tall = choose(9, [isHurt, 7], [isOpen, 7.5], [thrust < 0, 10.5]);
	let y = 15 + (isOpen ? 1 : 0) + (isTired ? 2 : 0);
	for (let thread of [-2, -1, 0, 1, 2]) {
		let x = 18 + thread * (wide / 3);
		let wave = Math.sin(thread * 2 + frame * 1.6) * 1.8 + step;
		let long = 15 - Math.abs(thread) * 2 - (thrust < 0 ? 5 : 0);
		let spread = Math.max(0, thrust) * thread * 3;
		let joints: Point[] = [
			[x, y + 1],
			[x + wave + spread * 0.5, y + 4 + long * 0.45],
			[x - wave + spread, y + 4 + long],
		];
		figure.draw(limb(joints, thread % 2 === 0 ? 1.5 : 1, 0.7, thread % 2 === 0 ? "de" : "ef"));
	}
	let dome = ball(18, y, wide, tall, "abc");
	let bell: Shape = (x, row) => (row > y + 2 ? null : dome(x, row));
	figure.draw(
		bell,
		...[-1, -0.34, 0.34, 1].map((place) => ball(18 + place * (wide - 2.4), y + 2.2, 2.8, 2, "bc")),
	);
	figure.mark(
		ball(18, y - 1, wide * 0.42, tall * 0.42, "d"),
		pixels(["ww.", "w..", "w.."], 18 - Math.round(wide * 0.66), Math.round(y - tall * 0.55)),
	);
	if (thrust !== 0) {
		let spark = ["y..", ".yy", "y.."];
		figure.mark(
			pixels(spark, 5, y + 9),
			pixels(["..y", "yy.", "..y"], 28, y + 7),
			pixels(["y", "y"], 18, y + 18),
		);
	}
	let look = view === "side" ? 4 : 0;
	drawEyes(
		figure,
		[18 + look - (view === "side" ? 1 : 0), y - 1],
		{ ...moment },
		["oo", "ox", "oo"],
		2,
	);
	return figure;
}

/** The jellyfish of the flooded ruins. */
export const jelly: CreatureDrawing = {
	width: 36,
	height: 40,
	feet: [18, 37],
	shadow: 0.8,
	lift: 4,
	rest: "flat",
	draw: drawJelly,
	palettes: coatsOf({
		a: "#ffd0f0",
		b: "#d878d0",
		c: "#8048a0",
		d: "#ffe8f8",
		e: "#f0a0d8",
		f: "#a860b8",
		x: "#ffffff",
		y: "#fff490",
	}),
};
