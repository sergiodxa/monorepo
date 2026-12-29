/**
 * Lucero, the bright star of the morning: a knight in white plate with the star itself behind the head, a cloak that
 * goes from the night to the dawn, and a lance that ends in a ray.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Figure as FigureOf, Point } from "../figure";

import { drawBiped } from "../biped";
import { canvasOf } from "../bosses/great";
import { coatsOf } from "../creature";
import { ball, choose, flat, limb, reach } from "../figure";
import { drawEyes } from "../human";

import { burst, driftOf, isRaising, lock } from "./parts";

const CANVAS = { width: 170, height: 150, feet: [85, 124], scale: 1.22 } as const;
const { figure: blank, size } = canvasOf(CANVAS);
const FEET: Point = [...CANVAS.feet];

/** The star, larger than the knight it stands behind, with a white heart. */
function drawStar(figure: FigureOf, at: Point, moment: Moment): void {
	let { frame, isTired, phase, thrust } = moment;
	let size =
		choose(37 + phase * 2, [isTired, 25], [thrust < 0 || isRaising(moment), 42 + phase * 2]) +
		(frame % 2);
	figure.draw(burst(at, { count: 8, inner: size * 0.44, outer: [size, size * 0.66] }, "y"));
	figure.mark(burst(at, { count: 8, inner: size * 0.38, outer: [size * 0.8, size * 0.52] }, "d"));
	figure.mark(ball(...at, size * 0.36, size * 0.36, "w"));
	if (phase > 0)
		figure.mark(
			burst(at, { count: 8, inner: size * 0.3, outer: [size * 0.86, size * 0.3], turn: 22.5 }, "d"),
		);
}

/** Its cloak: night at the shoulders and dawn at the hem. */
function drawCloak(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { lean, sway } = driftOf(moment);
	let isSide = moment.view === "side";
	let wide = isSide ? 13 : 19;
	let foot = FEET[1] - 6;
	let off = isSide ? -8 + lean : 0;
	let band = (from: number, to: number, key: string, grow: number): void => {
		let at = (share: number, side: number): Point => [
			x + off * share + side * (9 + (wide - 9) * share) + sway * share,
			y - 8 + (foot - y + 8) * share,
		];
		let shape = flat(
			[at(from, -1), at(from, 1), at(to, 1), at(to, 0), at(to, -1)].map(
				([px, py], index): Point => [px, py + (index === 3 ? grow : 0)],
			),
			key,
		);
		if (from === 0) figure.draw(shape);
		else figure.mark(shape);
	};
	figure.draw(
		flat(
			[
				[x - 9, y - 8],
				[x + 9, y - 8],
				[x + off + wide + sway, foot],
				[x + off + wide * 0.4 + sway, foot - 4],
				[x + off + sway, foot + 2],
				[x + off - wide * 0.5 + sway, foot - 4],
				[x + off - wide + sway, foot],
			],
			"n",
		),
	);
	band(0.34, 0.66, "p", 3);
	band(0.62, 0.9, "q", 3);
	if (moment.view === "up")
		figure.mark(
			...(
				[
					[-5, 4],
					[4, 9],
					[-1, 15],
				] as const
			).map(([across, down]) => ball(x + across, y + down - 6, 0.9, 0.9, "w")),
		);
}

/** Its plate: white over gold, with a small star on the chest, and a skirt of the same cloth as the cloak. */
function drawPlate(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let front = isSide ? 3 : 0;
	figure.draw(
		flat(
			[
				[x - 9, y + 5],
				[x + 9, y + 5],
				[x + 12, y + 19],
				[x + 4, y + 16],
				[x, y + 21],
				[x - 4, y + 16],
				[x - 12, y + 19],
			],
			"p",
		),
	);
	figure.mark(
		limb(
			[
				[x - 11, y + 17],
				[x - 4, y + 15],
				[x, y + 19],
				[x + 4, y + 15],
				[x + 11, y + 17],
			],
			0.8,
			0.8,
			"y",
		),
	);
	figure.draw(
		limb(
			[
				[x, y - 5],
				[x, y + 3],
			],
			isSide ? 9 : 11,
			isSide ? 7 : 8,
			"abc",
		),
	);
	figure.draw(
		limb(
			[
				[x - 8, y + 6],
				[x + 8, y + 6],
			],
			1.8,
			1.8,
			"yY",
		),
	);
	if (moment.view !== "up")
		figure.draw(burst([x + front, y - 3], { count: 4, inner: 1.8, outer: [6.4, 4.4] }, "y"));
	for (let side of isSide ? [0] : [-1, 1])
		figure.draw(
			ball(x + side * 13, y - 9, 6, 5, "abc"),
			lock(
				[
					[x + side * 13, y - 11],
					[x + side * 18, y - 15],
					[x + side * 21, y - 21],
				],
				2.4,
				"yY",
			),
		);
	if (moment.view === "up") drawCloak(figure, [x, y], moment);
}

/** Its head: a face of light in an open helm, with the star behind it. */
function drawHead(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	if (view === "up") drawStar(figure, [x, y + 2], moment);
	figure.draw(ball(x, y, 10.4, 10, "abc"));
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x, y - 8],
					[x, y + 7],
				],
				1,
				1,
				"y",
			),
		);
		return;
	}
	let face = x + (isSide ? 3 : 0);
	figure.draw(ball(face, y + 2, isSide ? 7 : 7.6, 7, "sS"));
	drawEyes(figure, [face + (isSide ? 1.4 : 0), y], moment, ["xxx", "xwx", ".x."], 1);
	if (thrust > 0 || isRaising(moment) || isHurt || isTired)
		figure.mark(ball(face + (isSide ? 2 : 0), y + 6.4, 1.8, 1.2, "Y"));
	figure.draw(
		flat(
			[
				[x - 10, y - 1],
				[x - 8, y - 9],
				[x, y - 12],
				[x + 8, y - 9],
				[x + 10, y - 1],
				[face + 5, y - 5],
				[face, y - 1],
				[face - 5, y - 5],
			],
			"b",
		),
		limb(
			[
				[x - 9, y - 2],
				[face, y - 6],
				[x + 9, y - 2],
			],
			1.3,
			1.3,
			"yY",
		),
	);
	figure.draw(burst([face, y - 7], { count: 4, inner: 1.6, outer: [6, 4] }, "w"));
}

const KNIGHT: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 20, width: 4.2, apart: 6, tones: "abc", foot: "yY" },
	torso: { width: 11, height: 11, tones: "abc" },
	arm: { length: 16, width: 3.8, tones: "abc", hand: "yY" },
	shoulders: 13,
	neck: 14,
	style: "thrust",
	lifts: (moment) => (isRaising(moment) ? { elbow: [9, -4], hand: [8, -19] } : null),
	back: (figure, at, moment) => {
		if (moment.view === "up") return;
		let star: Point = [at[0] - (moment.view === "side" ? 6 : 0), at[1] - 20];
		figure.head(star, () => drawStar(figure, star, moment));
		drawCloak(figure, at, moment);
	},
	clothes: drawPlate,
	head: drawHead,
	held: (figure, hand, angle, { phase, thrust }) => {
		let at = (along: number, across = 0): Point =>
			reach(reach(hand, angle, along), angle + 90, across);
		figure.draw(limb([at(-20), at(18)], 1.5, 1.5, "yY"), ball(...at(-20), 2.4, 2.4, "yY"));
		figure.draw(
			flat(
				[
					at(15, -2),
					at(19, -8),
					at(22, -2.6),
					at(40 + phase, 0),
					at(22, 2.6),
					at(19, 8),
					at(15, 2),
				],
				thrust === 0 ? "d" : "w",
			),
		);
		figure.mark(limb([at(18), at(34)], 0.8, 0.5, "y"));
	},
};

/** The lord of light. */
export const LUCERO: StyleCreature = {
	head: 99,
	drawing: {
		...size,
		shadow: 1.8,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(blank(), KNIGHT, moment),
		palettes: coatsOf({
			a: "#ffffff",
			b: "#f0ecfc",
			c: "#bcb4e0",
			d: "#fffcd8",
			e: "#ffe890",
			f: "#c89848",
			n: "#5058b0",
			p: "#d870b0",
			q: "#ffb888",
			s: "#fff4c8",
			S: "#f0cc88",
			x: "#3858a8",
			y: "#ffd848",
			Y: "#b88028",
		}),
	},
};
