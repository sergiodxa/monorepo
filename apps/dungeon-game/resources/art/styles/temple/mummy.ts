/**
 * The Mummy: a broad body wound in linen that comes loose at its arms, under the striped headcloth of a king. The
 * cloth falls once nothing is left to stop a blow, and leaves a wrapped head with one eye.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels } from "../../creatures/figure";

/** Bands of linen over a volume, each with its shaded edge, leaning as they were wound. */
function wound(shape: Shape, lean = 0.35, salt = 0): Shape {
	let bands: Shape = (x, y) => {
		if (shape(x, y) === null) return null;
		return Math.floor(y + x * lean + salt + 60) % 3 === 0 ? "c" : null;
	};
	return Object.assign(bands, shape.box === undefined ? {} : { box: shape.box });
}

/** An end of linen that hangs and moves with its step. */
function drawEnd(figure: Figure, [x, y]: Point, way: number, long: number): void {
	figure.draw(
		limb(
			[
				[x, y],
				[x + way * 1.6, y + long * 0.5],
				[x + way * 0.6, y + long],
			],
			1.2,
			0.9,
			"ab",
		),
	);
}

/** The headcloth: striped, wide at the shoulders, with a serpent of gold over the brow. */
function drawCloth(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let isSide = view === "side";
	let stripes = (shape: Shape): Shape =>
		Object.assign(
			(column: number, row: number) =>
				shape(column, row) !== null && Math.floor(row - y + 40) % 4 < 2 ? "e" : null,
			{ box: shape.box! },
		);
	let lobe = (side: number): void => {
		let wing = flat(
			[
				[x + side * 4, y - 5],
				[x + side * 8.4, y - 2],
				[x + side * 11.4, y + 9],
				[x + side * 4.6, y + 9],
			],
			"d",
		);
		figure.draw(wing);
		figure.mark(stripes(wing));
	};
	if (isSide) {
		let fall = flat(
			[
				[x - 1, y - 6],
				[x - 8, y - 3],
				[x - 10.6, y + 9],
				[x - 2, y + 9],
				[x + 1, y],
			],
			"d",
		);
		figure.draw(fall);
		figure.mark(stripes(fall));
	} else for (let side of [-1, 1]) lobe(side);
	let crown = flat(
		[
			[x - 8, y - 1.6],
			[x - 6, y - 7.4],
			[x, y - 9],
			[x + 6, y - 7.4],
			[x + (isSide ? 6.6 : 8), y - 1.6],
			[x, y - 3],
		],
		"d",
	);
	if (view === "up") {
		let back = flat(
			[
				[x - 8, y - 2],
				[x - 6, y - 7.4],
				[x, y - 9],
				[x + 6, y - 7.4],
				[x + 8, y - 2],
				[x + 5, y + 9],
				[x, y + 12],
				[x - 5, y + 9],
			],
			"d",
		);
		figure.draw(back);
		figure.mark(stripes(back));
		return;
	}
	figure.draw(crown);
	figure.mark(stripes(crown));
	let brow = x + (isSide ? 5.6 : 0);
	figure.draw(
		limb(
			[
				[brow, y - 4],
				[brow + (isSide ? 1.6 : 0), y - 9.6],
			],
			1.1,
			1.5,
			"yY",
		),
	);
}

/** The head: linen with a gap where something still looks out. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isBare, thrust, view } = moment;
	let skull = ball(x, y, 6.4, 6.2, "abc");
	figure.draw(skull);
	figure.mark(wound(skull, view === "up" ? -0.3 : 0.4));
	if (view !== "up") {
		let front = view === "side" ? 2.6 : 0;
		figure.mark(
			flat(
				[
					[x - 5 + front, y - 1.6],
					[x + 5 + front * 0.9, y - 2.4],
					[x + 5 + front * 0.9, y + 1.4],
					[x - 5 + front, y + 2],
				],
				"o",
			),
		);
		if (moment.isHurt || moment.isTired)
			figure.mark(pixels(["cc..cc"], Math.round(x - 3 + front), Math.round(y)));
		else {
			let eyes = choose(
				["xx..xx", "xx..xx"],
				[view === "side", ["xx", "xx"]],
				[isBare, [".xx.", ".xx."]],
			);
			figure.mark(pixels(eyes, Math.round(x - eyes[0]!.length / 2 + front), Math.round(y - 1)));
		}
		if (thrust !== 0) figure.mark(ball(x + front, y + 4.4, 1.8, 1.4, "o"));
	}
	if (isBare) drawEnd(figure, [x - 5.6, y - 2], -1, 9);
	else drawCloth(figure, [x, y], moment);
}

const BUILD: Biped = {
	x: 30,
	feet: 42,
	leg: { length: 6, width: 2.4, apart: 3, tones: "abc", foot: "bc" },
	torso: { width: 6.6, height: 6, tones: "abc" },
	arm: { length: 8.4, width: 2, tones: "abc", hand: "ab" },
	neck: 7.4,
	style: "claw",
	head: drawFace,
	clothes: (figure, [x, y], { view }) => {
		figure.mark(wound(ball(x, y, view === "side" ? 5.6 : 6.6, 6, "a"), -0.4, 1));
		if (view === "up") return;
		let front = view === "side" ? 1.4 : 0;
		figure.draw(
			flat(
				[
					[x - 5 + front, y - 5],
					[x + 5 + front, y - 5],
					[x + 3 + front, y - 1.4],
					[x + front, y],
					[x - 3 + front, y - 1.4],
				],
				"y",
			),
		);
		figure.mark(pixels(["Y.e.Y", ".eYe.", "..e.."], Math.round(x - 2 + front), Math.round(y - 4)));
	},
	/** Each arm is wound as its body is, with an end that hangs until it is shot out. */
	held: (figure, hand, _angle, { step, thrust, view }) => {
		figure.mark(wound(ball(hand[0], hand[1], 2.2, 2.2, "a"), 0.6));
		if (thrust > 0) return;
		drawEnd(figure, [hand[0], hand[1] + 1], view === "side" ? -1 : 1, 7 + step);
	},
	other: (figure, hand, _angle, { step, thrust }) => {
		if (thrust <= 0) drawEnd(figure, [hand[0], hand[1] + 1], -1, 5 - step);
	},
};

/** The Mummy. */
export const MUMMY: StyleCreature = {
	head: 34,
	drawing: {
		width: 60,
		height: 54,
		feet: [30, 42],
		shadow: 1.1,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(60, 54), BUILD, moment),
		palettes: coatsOf({
			a: "#f4e8c8",
			b: "#cdb890",
			c: "#8c7458",
			d: "#e8b440",
			e: "#2c5ca0",
			f: "#1c3868",
			y: "#ffd868",
			Y: "#b87c28",
			x: "#58ffb8",
		}),
	},
};
