/**
 * The armor a spell of the forge stands up: plates with nobody inside, held apart by the fire that moves them, and a
 * hammer in its gloves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, choose, Figure, flat, limb, pixels, reach, rod } from "./figure";
import { drawFlame } from "./forge/draw-flame";

/** A plate from its corners, lit on the side the light comes from. */
function plate(corners: ReadonlyArray<Point>, lit: ReadonlyArray<Point>): Shape[] {
	return [flat(corners, "b"), flat(lit, "a")];
}

/** The slits of the visor, which burn while it stands and go out as it is hurt. */
function drawVisor(figure: Figure, [x, y]: Point, { isHurt, isTired, view }: Moment): void {
	if (view === "up") return;
	let lit = isHurt || isTired ? "R" : "y";
	let isSide = view === "side";
	let slit = isSide
		? ["kkkkkkk", `kkk${lit}${lit}${lit}k`]
		: ["kkkkkkkkk", `k${lit}${lit}kkk${lit}${lit}k`];
	figure.mark(pixels(slit, Math.round(x - (isSide ? 0.5 : 4.5)), Math.round(y - 1)));
	let holes = isSide ? ["k.k"] : ["k.k.k"];
	figure.mark(pixels(holes, Math.round(x + (isSide ? 2 : -2.5)), Math.round(y + 3)));
}

const ARMOR: Biped = {
	x: 32,
	feet: 43,
	leg: { length: 9, width: 2.6, apart: 4, tones: "abc", foot: "ab" },
	torso: { width: 7.4, height: 6.8, tones: "abc" },
	arm: { length: 10, width: 2, tones: "bc", hand: "abc" },
	shoulders: 8.4,
	neck: 8.6,
	style: "swing",
	back: (figure, [x, y], { frame, step, view }) => {
		if (view === "down") return;
		let way = view === "side" ? -1 : 0;
		let sway = step + (frame % 2);
		figure.draw(
			flat(
				[
					[x + way * 3 - 5, y - 6],
					[x + way * 3 + 5, y - 6],
					[x + way * 5 + 6 + sway, y + 11],
					[x + way * 5 + 2, y + 9],
					[x + way * 5 - 2 + sway, y + 12],
					[x + way * 5 - 6 + sway, y + 9],
				],
				"e",
			),
		);
		figure.mark(
			limb(
				[
					[x + way * 3 - 2, y - 4],
					[x + way * 5 - 2 + sway, y + 9],
				],
				0.7,
				0.7,
				"f",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		let front = view === "side" ? 2 : 0;
		if (view !== "up") {
			figure.mark(
				limb(
					[
						[x + front, y - 5],
						[x + front, y + 3],
					],
					0.6,
					0.6,
					"c",
				),
			);
			figure.mark(pixels([".d.", "ddd", ".d."], Math.round(x + front - 1.5), Math.round(y - 3)));
		}
		figure.mark(
			limb(
				[
					[x - 6, y + 4],
					[x + 6, y + 4],
				],
				1.1,
				1.1,
				"R",
			),
			limb(
				[
					[x - 5, y + 4],
					[x + 5, y + 4],
				],
				0.5,
				0.5,
				"y",
			),
		);
		for (let side of view === "side" ? [0] : [-1, 1]) {
			let at = x + side * 8.6;
			figure.draw(ball(at, y - 4.6, 4.2, 3.4, "abc"));
			figure.mark(
				limb(
					[
						[at - 3, y - 2.2],
						[at + 3, y - 2.2],
					],
					0.6,
					0.6,
					"d",
				),
			);
		}
	},
	head: (figure, [x, y], moment) => {
		let { frame, view } = moment;
		let isSide = view === "side";
		figure.mark(ball(x, y + 6.4, 3.2, 1.6, "r"), ball(x, y + 6.2, 1.8, 0.9, "y"));
		let nose = isSide ? 2 : 0;
		figure.draw(
			...plate(
				[
					[x - 6, y + 5],
					[x - 6.6, y - 2],
					[x - 4, y - 6.4],
					[x + 4, y - 6.4],
					[x + 6.6 + nose, y - 1],
					[x + 5 + nose, y + 5],
				],
				[
					[x - 5.6, y - 2],
					[x - 3.6, y - 5.6],
					[x + 1, y - 5.6],
					[x - 2, y - 2],
				],
			),
			flat(
				[
					[x + 2, y + 5],
					[x + 6 + nose, y - 1],
					[x + 5 + nose, y + 5],
				],
				"c",
			),
		);
		figure.mark(
			limb(
				[
					[x + (isSide ? 1 : 0), y - 6],
					[x + (isSide ? 1 : 0), y + (view === "up" ? 4 : -2)],
				],
				0.7,
				0.7,
				"d",
			),
		);
		drawVisor(figure, [x + nose, y], moment);
		drawFlame(
			figure,
			[x - (isSide ? 1 : 0), y - 7],
			2.3,
			choose(-1, [frame % 2 === 0, 1]) - (isSide ? 2 : 0),
		);
	},
	held: (figure, hand, angle) => {
		figure.draw(rod(hand, angle, -4, 11, 1, "gG"));
		let [x, y] = reach(hand, angle, 12);
		figure.draw(rod([x, y], angle + 90, -4.4, 4.4, 3.3, "abc"));
		figure.mark(
			rod([x, y], angle + 90, -4.6, -3.6, 1.6, "y"),
			rod([x, y], angle + 90, 3.6, 4.6, 1.6, "y"),
		);
	},
};

/** The living armor. */
export const livingArmor: CreatureDrawing = {
	width: 64,
	height: 48,
	feet: [32, 43],
	shadow: 1.4,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(64, 48), ARMOR, moment),
	palettes: coatsOf({
		w: "#fff8d0",
		y: "#ffd860",
		r: "#f48a3c",
		R: "#b04428",
		k: "#1c1424",
		a: "#d0d8e8",
		b: "#8490b0",
		c: "#4a5274",
		d: "#f0c870",
		e: "#a83848",
		f: "#682038",
		g: "#a87848",
		G: "#684430",
		x: "#ffd860",
	}),
};
