/**
 * The drowned sailor. Part of the creatures of the ruins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, pixels, reach, rod } from "../figure";
import { drawHead, personAt } from "../human";

import { WATER } from "./water";

/** The anchor the drowned one swings, with what is left of its chain around the hand. */
function drawAnchor(figure: Figure, hand: Point, angle: number): void {
	let crown = reach(hand, angle, 14);
	let arms = [-1, 1].map((side) => reach(reach(crown, angle + 90 * side, 6), angle + 180, 4.4));
	figure.draw(
		rod(hand, angle, -1, 14, 1.2, "nm"),
		limb(curve([arms[0]!, reach(crown, angle, 0.4), arms[1]!]), 1.3, 1.3, "nm"),
		...arms.map((at) => ball(at[0], at[1], 2, 2, "n")),
	);
	figure.draw(rod(reach(hand, angle, 3.6), angle + 90, -3, 3, 0.9, "nm"));
	figure.mark(
		ball(...reach(hand, angle + 160, 3.2), 1, 1, "n"),
		ball(...reach(hand, angle + 170, 5.6), 1, 1, "m"),
	);
}

const DROWNED: Biped = {
	...personAt([28, 40]),
	style: "swing",
	leg: { length: 5, width: 1.8, apart: 2.7, tones: "ef", foot: "sS" },
	head: (figure, [x, y], moment) => {
		drawHead(figure, [x, y], moment, "long");
		if (!moment.isBare) drawHat(figure, [x, y], moment);
		if (moment.view === "down" && !moment.isHurt) {
			figure.mark(pixels(["oo", "xo"], x - 4, y + 3), pixels(["oo", "ox"], x + 2, y + 3));
			figure.mark(pixels([thrustMouth(moment)], x - 1, y + 5));
		}
	},
	clothes: (figure, [x, y]) => {
		let shirt = ball(x, y, 5, 4.4, "e");
		figure.mark((column, row) => (Math.floor(row - y + 20) % 3 === 0 ? shirt(column, row) : null));
	},
	held: drawAnchor,
};

/** The hat of a captain with weeds in its brim, which falls once the drowned one has nothing left to stop a blow. */
function drawHat(figure: Figure, [x, y]: Point, moment: Moment): void {
	let brim = moment.view === "side" ? 1 : 0;
	figure.draw(
		ball(x, y - 6, 5.4, 4, "eef"),
		flat(
			[
				[x - 11 + brim, y - 6],
				[x - 6, y - 5],
				[x, y - (moment.view === "up" ? 3 : 6)],
				[x + 6, y - 5],
				[x + 11 + brim, y - 6],
				[x + 7, y - 2],
				[x, y - 1.5],
				[x - 7, y - 2],
			],
			"f",
		),
	);
	figure.mark(
		limb(
			[
				[x - 7, y - 3],
				[x, y - 2.2],
				[x + 7, y - 3],
			],
			0.55,
			0.55,
			"g",
		),
	);
	figure.draw(
		limb(
			[
				[x - 7, y - 2],
				[x - 8, y + 3],
				[x - 7, y + 6],
			],
			0.9,
			0.6,
			"h",
		),
		limb(
			[
				[x + 7 - brim * 3, y - 2],
				[x + 8 - brim * 4, y + 2],
			],
			0.9,
			0.6,
			"h",
		),
	);
	if (moment.view === "down") figure.mark(pixels(["w.w", ".w.", "w.w"], x - 1, y - 8));
}

/** A closed mouth, or one that moans as it attacks. */
function thrustMouth({ thrust }: Moment): string {
	return thrust === 0 ? ".o" : "oo";
}

/** The drowned sailor. */
export const drowned: CreatureDrawing = {
	width: 56,
	height: 50,
	feet: [28, 40],
	shadow: 1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(56, 50), DROWNED, moment),
	palettes: coatsOf(
		{
			...WATER,
			a: "#e8e4d0",
			b: "#b0b4a8",
			c: "#6c7880",
			d: "#e88878",
			e: "#405c98",
			f: "#28386c",
			g: "#d8a848",
			h: "#3c8048",
			l: "#80b850",
			H: "#24503c",
			s: "#a0d8c8",
			S: "#589898",
			x: "#fff070",
			n: "#b4b8c8",
			m: "#5c6480",
		},
		{ strong: { s: "#8890c0", S: "#505888" }, rare: { s: "#e8fff0", S: "#90c8b8" } },
	),
};
