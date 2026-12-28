/**
 * The Kobold: a small scaled person with the snout of a dog, always crouched, who keeps a coil of rope for its snares
 * and jabs with a splinter of flint from behind a stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, rod } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The room it is drawn in. */
const FRAME = { width: 48, height: 40 } as const;
const FEET: Point = [24, 34];

/** Its crest, which spreads to both sides of the skull: it lies back when it hurts and rises before a jab. */
function drawCrest(figure: Figure, [x, y]: Point, { isHurt, thrust, view }: Moment): void {
	let rise = choose(0, [isHurt, -2.4], [thrust < 0, 2.4]);
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x + 2, y - 3],
					[x - 2, y - 9 - rise],
					[x - 11, y - 7 - rise],
					[x - 8, y - 2],
					[x - 10, y + 3],
					[x - 3, y + 3],
				],
				"d",
			),
		);
		return;
	}
	let foot = view === "up" ? y + 4 : y - 3;
	figure.draw(
		flat(
			[
				[x - 5, y + 1],
				[x - 11, y - 5 - rise],
				[x - 4, y - 6],
				[x, y - 9 - rise * 0.6],
				[x + 4, y - 6],
				[x + 11, y - 5 - rise],
				[x + 5, y + 1],
				[x, foot],
			],
			"d",
		),
	);
}

/** Its head from the side: a long snout with a dark nose, before a round skull. */
function drawProfile(figure: Figure, [x, y]: Point, moment: Moment): void {
	let gape = Math.max(0, moment.thrust) * 1.6;
	drawCrest(figure, [x, y], moment);
	if (gape > 0)
		figure.draw(
			limb(
				[
					[x + 2, y + 3],
					[x + 7, y + 4 + gape],
				],
				1.8,
				1.2,
				"b",
			),
		);
	figure.draw(
		ball(x, y, 6.6, 5.8, "abc"),
		limb(
			[
				[x + 3, y + 1.4],
				[x + 9, y + 2],
			],
			3.2,
			2,
			"ab",
		),
	);
	figure.mark(pixels(["oo", "oo"], Math.round(x + 9), Math.round(y)));
	drawEyes(figure, [x + 1, y - 2], moment, ["oo.", "xoo", "xx."], 0);
}

/** Its head: the crest over a round skull, two large eyes and a short snout with a dark nose. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { thrust, view } = moment;
	if (view === "side") {
		drawProfile(figure, [x + 1, y], moment);
		return;
	}
	if (view === "down") drawCrest(figure, [x, y], moment);
	figure.draw(ball(x, y, 7.4, 6, "abc"));
	if (view === "up") {
		drawCrest(figure, [x, y], moment);
		return;
	}
	drawEyes(figure, [x, y - 2], moment, ["oo.", "xoo", "xx."], 2);
	figure.draw(ball(x, y + 3.6 + Math.max(0, thrust) * 0.6, 3.8, 3, "ab"));
	figure.mark(pixels(["oooo", ".oo."], Math.round(x - 2), Math.round(y + 2)));
}

/** The coil of rope it carries on its back, which its body hides from the front. */
function drawCoil(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y, 3.8, 3.6, "y"));
	figure.mark(ball(x, y, 1.6, 1.5, "K"));
}

const BUILD: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 4.4, width: 1.9, apart: 3, tones: "bc", foot: "bc" },
	torso: { width: 5, height: 4.4, tones: "kK" },
	arm: { length: 6.2, width: 1.6, tones: "abc", hand: "ab" },
	neck: 5.2,
	style: "thrust",
	back: (figure, [x, y], { frame, step, view }) => {
		let wag = step * 2 + (frame % 2 === 0 ? 0.6 : -0.6);
		let isSide = view === "side";
		let places: Point[] = isSide
			? [
					[x - 2, y + 2],
					[x - 8, y + 5],
					[x - 13, y + 2 - wag],
				]
			: [
					[x + 5, y + 5],
					[x + 8, y + 6],
					[x + 12, y + 2 + wag],
				];
		figure.draw(limb(curve(places), 2.6, 1, "bc"));
	},
	clothes: (figure, [x, y], { view }) => {
		if (view === "side") drawCoil(figure, [x - 3.4, y - 0.4]);
		if (view === "up") drawCoil(figure, [x - 1, y + 2.4]);
	},
	head: drawFace,
	held: (figure, hand, turn, { thrust, view }) => {
		let angle = view === "side" ? choose(turn, [thrust === 0, 100], [thrust < 0, -80]) : turn;
		figure.draw(rod(hand, angle, 1, 6, 1.5, "nm"), rod(hand, angle, 6, 8, 0.8, "n"));
	},
};

/** The Kobold. */
export const KOBOLD: StyleCreature = {
	head: 24,
	hint: "caves/kobold-hidden",
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.9,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), BUILD, moment),
		palettes: coatsOf({
			a: "#e48c58",
			b: "#ac5034",
			c: "#64282c",
			d: "#58bca4",
			e: "#389088",
			f: "#205058",
			k: "#8c6444",
			K: "#543828",
			y: "#d0a868",
			n: "#d8dce8",
			m: "#8890a4",
			x: "#d8ff58",
		}),
	},
};
