/**
 * The bellringer. Part of those who wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels, reach } from "../figure";

/** A bell hung by its crown from a point, its mouth toward an angle in degrees from the top. */
function drawBell(figure: Figure, hung: Point, angle: number): void {
	let across = (along: number, side: number): Point =>
		reach(reach(hung, angle, along), angle + 90, side);
	let wall = (from: number, to: number): Point[] => [
		across(1, from * 3),
		across(4, from * 5),
		across(11, from * 6),
		across(14, from * 8.5),
		across(14, to * 8.5),
		across(11, to * 6),
		across(4, to * 5),
		across(1, to * 3),
	];
	figure.draw(ball(...across(15.5, 0), 2.2, 2.2, "kK"));
	figure.draw(ball(...across(0, 0), 1.8, 1.8, "gG"), flat(wall(-1, 1), "g"));
	let isLit = Math.cos(((angle + 90) * Math.PI) / 180) > 0 ? 1 : -1;
	figure.mark(
		flat(wall(0.2 * isLit, isLit), "G"),
		limb([across(5, -3 * isLit), across(11, -4 * isLit)], 0.9, 0.9, "h"),
		limb([across(11.5, -6.5), across(11.5, 6.5)], 0.6, 0.6, "k"),
	);
}

const RINGER: Biped = {
	x: 30,
	feet: 52,
	leg: { length: 10, width: 2.6, apart: 4, tones: "cc", foot: "kK" },
	torso: { width: 9, height: 9.5, tones: "abc" },
	arm: { length: 9, width: 2.7, tones: "abc", hand: "sS" },
	neck: 6,
	style: "swing",
	back: (figure, [x, y], { step }) => {
		figure.draw(
			flat(
				[
					[x - 8, y - 7],
					[x + 8, y - 7],
					[x + 11 + step, y + 11],
					[x + 5, y + 9],
					[x, y + 12],
					[x - 5, y + 9],
					[x - 11 + step, y + 11],
				],
				"c",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		figure.draw(
			flat(
				[
					[x - 8, y],
					[x + 8, y],
					[x + 9, y + 10],
					[x + 4, y + 12],
					[x, y + 10],
					[x - 4, y + 12],
					[x - 9, y + 10],
				],
				"b",
			),
		);
		figure.mark(
			flat(
				[
					[x + 3, y + 1],
					[x + 8, y + 1],
					[x + 9, y + 10],
					[x + 5, y + 11],
				],
				"c",
			),
		);
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x - 8, y + 1],
					[x + 8, y + 1],
				],
				1.1,
				1.1,
				"e",
			),
			...[-5, 0, 5].map((side) => pixels([".g.", "ggG", "gGG"], x + side - 1, y + 2)),
		);
	},
	head: (figure, [x, y], { isHurt, isTired, view }) => {
		let lean = view === "side" ? 1 : 0;
		figure.draw(
			ball(x, y, 8, 8, "abc"),
			flat(
				[
					[x - 6, y - 4],
					[x - 3 - lean * 4, y - 13],
					[x + 5, y - 5],
				],
				"b",
			),
			ball(x, y + 5, 8.6, 3.4, "bc"),
		);
		if (view === "up") return;
		let [faceX, faceY]: Point = [x + lean * 3, y + 1];
		figure.mark(ball(faceX, faceY, 5 - lean, 5, "o"));
		if (isHurt) {
			figure.mark(pixels(["x.x", ".x.", "x.x"], Math.round(faceX - 1), Math.round(faceY - 1)));
			return;
		}
		let eye = isTired ? ["xx"] : ["xx", "xx"];
		let at = Math.round(faceY - 1);
		figure.mark(pixels(eye, Math.round(faceX + (lean === 1 ? 0 : 1)), at));
		if (lean === 0) figure.mark(pixels(eye, Math.round(faceX - 3), at));
	},
	held: (figure, hand, angle, { frame, thrust, view }) => {
		let swings = thrust === 0 ? 180 + (frame % 2 === 0 ? 4 : -4) : angle;
		if (view === "down" && thrust > 0) swings = 175;
		let hung = reach(hand, swings, thrust === 0 ? 0 : 5);
		figure.draw(limb([hand, hung], 0.9, 0.9, "kK"));
		drawBell(figure, hung, swings);
	},
};

/** The bellringer. */
export const bellringer: CreatureDrawing = {
	width: 64,
	height: 60,
	feet: [30, 52],
	shadow: 1.4,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(64, 60), RINGER, moment),
	palettes: coatsOf({
		a: "#8c7ca8",
		b: "#5c4c80",
		c: "#382c58",
		d: "#e8c878",
		e: "#a83848",
		f: "#5e2038",
		g: "#e8b850",
		G: "#a06828",
		h: "#fff0b0",
		k: "#807888",
		K: "#484050",
		s: "#d8d0b8",
		S: "#988c80",
		x: "#ffd860",
	}),
};
