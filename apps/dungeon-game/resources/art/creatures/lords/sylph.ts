/**
 * Sylph, the lady of the air: a gown made of clouds that ends in a whirl, four wings as thin as those of a dragonfly
 * and hair that the wind never leaves alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Figure as FigureOf, Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { driftOf, isDown, isRaising, lock } from "./parts";

const FRAME = { width: 132, height: 116 } as const;
const FEET: Point = [66, 104];

/** Her four wings, long and veined, which beat as she stays in the air. */
function drawWings(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { frame, isTired, phase, thrust, view } = moment;
	let beat = choose(frame % 2 === 0 ? 0 : 5, [isTired, -14], [thrust < 0 || isRaising(moment), 9]);
	let long = 1 + phase * 0.08;
	let isSide = view === "side";
	for (let side of isSide ? [-1] : [-1, 1])
		for (let [across, up, wide, key] of [
			[34, -6, 6.4, "f"],
			[42, 22, 8, "e"],
		] as const) {
			let tip: Point = [x + side * across * long, y - (up + beat) * long];
			let half: Point = [x + side * across * 0.62, y - (up + beat) * 0.66];
			figure.draw(
				limb(curve([[x + side * 3, y - 2], half, tip]), 2, 1, key),
				ball(half[0] + side * across * 0.16, half[1] - (up + beat) * 0.14, wide * 1.5, wide, key),
				limb([half, tip], wide, 2, key),
			);
			figure.mark(
				limb([[x + side * 4, y - 2], half, tip], 0.8, 0.5, "w"),
				ball(tip[0] - side * 3, tip[1] + 1, 1.8, 1.6, phase > 0 ? "y" : "d"),
			);
		}
}

/** Her gown: clouds in tiers, and under them the wind that holds her up. */
function drawGown(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { lean, sway } = driftOf(moment);
	let isSide = moment.view === "side";
	let foot = FEET[1];
	for (let [index, [up, wide]] of (
		[
			[5, 13],
			[12, 10],
			[18, 6.6],
		] as const
	).entries())
		figure.mark(
			ball(x + sway * (index - 1) + lean, foot - up, wide, 2.6, "e"),
			ball(x + sway * (index - 1) + lean + 1, foot - up - 1, wide - 2.6, 1.4, "w"),
		);
	let tier = (down: number, wide: number, tones: string): void => {
		figure.draw(
			...[-1, -0.5, 0, 0.5, 1].map((share) =>
				ball(
					x + share * wide + lean * (down / 26) + (sway * down) / 30,
					y + down - Math.abs(share) * 2,
					wide * 0.42,
					5.6,
					tones,
				),
			),
		);
	};
	figure.draw(
		flat(
			[
				[x - 5, y + 2],
				[x + 5, y + 2],
				[x + 13 + lean, y + 24],
				[x + sway + lean * 1.6, y + 36],
				[x - 13 + lean, y + 24],
			],
			"b",
		),
	);
	tier(25, 13, "bc");
	tier(18, 11.6, "abc");
	tier(11, 9, "abc");
	figure.draw(
		limb(
			[
				[x, y - 4],
				[x, y + 5],
			],
			isSide ? 5.6 : 7,
			isSide ? 4.6 : 5,
			"abc",
		),
	);
	figure.draw(
		limb(
			[
				[x - 5, y + 5],
				[x + 5, y + 5],
			],
			1.7,
			1.7,
			"gG",
		),
	);
	if (moment.view !== "up")
		figure.draw(
			flat(
				[
					[x - 3, y + 3],
					[x + 3, y + 7],
					[x + 3, y + 3],
					[x - 3, y + 7],
				],
				"y",
			),
		);
	let trail = moment.thrust > 0 ? 8 : 0;
	figure.draw(
		lock(
			[
				[x + 4, y + 6],
				[x + 14, y + 10 + sway],
				[x + 20 + trail, y + 4 - sway],
				[x + 27 + trail, y + 9],
			],
			1.8,
			"gG",
		),
	);
}

/** Her hair, in long locks that go where the wind does, with a leaf or two in it. */
function drawHair(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { frame, isTired, thrust, view } = moment;
	let sway = frame % 2 === 0 ? 2 : -2;
	let lift = choose(0, [isTired, 12], [thrust < 0 || isRaising(moment), -9]);
	let way = view === "side" ? -1 : 1;
	figure.draw(
		lock(
			[
				[x - 4 * way, y - 5],
				[x + 9 * way, y - 13],
				[x + 20 * way, y - 10 + lift + sway],
				[x + 31 * way, y - 17 + lift],
			],
			5,
			"hhH",
		),
		lock(
			[
				[x, y - 2],
				[x + 12 * way, y - 4],
				[x + 21 * way, y + 1 + lift - sway],
				[x + 29 * way, y - 4 + lift],
			],
			4.6,
			"hhH",
		),
		lock(
			[
				[x - 6 * way, y - 4],
				[x - 11 * way, y + 3],
				[x - 9 * way, y + 11 + sway * 0.5],
				[x - 14 * way, y + 17],
			],
			3.4,
			"hH",
		),
	);
	figure.draw(
		flat(
			[
				[x + 15 * way, y - 13 + lift],
				[x + 20 * way, y - 18 + lift],
				[x + 22 * way, y - 12 + lift],
			],
			"l",
		),
	);
}

/** Her head, small and bright, with a circlet of three feathers. */
function drawHead(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	drawHair(figure, [x, y], moment);
	if (view === "up") figure.draw(ball(x, y, 9.4, 9, "hhH"));
	else {
		let face = x + (isSide ? 2 : 0);
		figure.draw(ball(x, y, 9.2, 8.8, "hhH"), ball(face, y + 2, isSide ? 7 : 7.4, 6.4, "sS"));
		figure.mark(
			flat(
				[
					[face - 8, y - 1],
					[face - 5, y - 6],
					[face + 7, y - 6],
					[face + 8, y - 1],
					[face + 3, y - 3],
					[face - 2, y - 2],
				],
				"h",
			),
		);
		drawEyes(figure, [face + (isSide ? 1.4 : 0), y + 1], moment, ["ooo", "xwo", ".x."], 1);
		let isOpen = thrust > 0 || isRaising(moment);
		figure.mark(
			pixels(
				isOpen || isHurt || isTired ? ["rr", "rr"] : ["rr"],
				Math.round(face + (isSide ? 3 : 0)) - 1,
				Math.round(y + 6),
			),
		);
	}
	figure.draw(
		...[-6, 0, 6].map((across) =>
			lock(
				[
					[x + across * 0.7, y - 6],
					[x + across, y - 13],
					[x + across * 1.4 + 1, y - (across === 0 ? 20 : 16)],
				],
				2.6,
				across === 0 ? "wd" : "de",
			),
		),
		limb(
			[
				[x - 7, y - 6],
				[x + 7, y - 6],
			],
			1.3,
			1.3,
			"yY",
		),
	);
}

/** The wind in a hand, a ring that opens as she gathers it. */
function drawBreeze(
	figure: FigureOf,
	[x, y]: Point,
	_angle: number,
	{ frame, thrust }: Moment,
): void {
	let wide = thrust === 0 ? 4 : 7 + thrust * -2;
	let way = frame % 2 === 0 ? 1 : -1;
	figure.mark(
		lock(
			[
				[x - wide * way, y],
				[x, y - wide],
				[x + wide * way, y],
				[x, y + wide * 0.7],
			],
			1.4,
			"w",
		),
		lock(
			[
				[x + wide * way, y + 1],
				[x, y + wide],
				[x - wide * way, y + 2],
			],
			1.2,
			"e",
		),
	);
}

const LADY: Biped = {
	x: FEET[0],
	feet: 66,
	leg: { length: 0, width: 0, apart: 0, tones: "b", foot: "b" },
	torso: { width: 7, height: 8, tones: "abc" },
	arm: { length: 14, width: 2.4, tones: "ab", hand: "sS" },
	shoulders: 7,
	neck: 13,
	style: "claw",
	lifts: (moment) => (isRaising(moment) ? { elbow: [9, -4], hand: [13, -16] } : null),
	back: (figure, at, moment) => drawWings(figure, [at[0], at[1] - 2], moment),
	clothes: drawGown,
	head: drawHead,
	held: drawBreeze,
	other: drawBreeze,
};

/** What stays of her: a cloud that comes apart, a sash and the feathers of her circlet. */
function drawCloud(): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let [x, y] = FEET;
	figure.draw(
		...(
			[
				[-20, 7],
				[-7, 11],
				[8, 10],
				[21, 6],
			] as const
		).map(([across, size]) => ball(x + across, y - size * 0.7, size * 1.2, size * 0.8, "abc")),
	);
	figure.mark(ball(x - 34, y - 12, 4, 1.4, "e"), ball(x + 33, y - 15, 5, 1.4, "e"));
	figure.draw(
		...[-6, 0, 6].map((across) =>
			lock(
				[
					[x + across * 0.7, y - 15],
					[x + across, y - 22],
					[x + across * 1.4 + 1, y - 27],
				],
				2.6,
				"de",
			),
		),
		limb(
			[
				[x - 7, y - 15],
				[x + 7, y - 15],
			],
			1.3,
			1.3,
			"yY",
		),
	);
	return figure;
}

/** The lady of the air. */
export const SYLPH: StyleCreature = {
	head: 84,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.2,
		rest: null,
		extras: ["drink"],
		draw: (moment) =>
			isDown(moment) ? drawCloud() : drawBiped(new Figure(FRAME.width, FRAME.height), LADY, moment),
		palettes: coatsOf({
			a: "#ffffff",
			b: "#c8ece4",
			c: "#80bcc0",
			d: "#f0fff0",
			e: "#a0ecd0",
			f: "#68c0b8",
			g: "#58c890",
			G: "#308068",
			h: "#d8f490",
			H: "#88b858",
			l: "#50a048",
			r: "#c85070",
			s: "#fce4d0",
			S: "#e0a898",
			x: "#30a878",
			y: "#ffe070",
			Y: "#c89838",
		}),
	},
};
