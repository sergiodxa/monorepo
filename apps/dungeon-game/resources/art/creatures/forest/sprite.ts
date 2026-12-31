/**
 * The sprite, whose song strengthens the others. Part of the creatures of the forest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Tones } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels, reach } from "../figure";

/** A pair of clear wings behind a small body, raised or lowered by the frame. */
function drawWings(
	figure: Figure,
	[x, y]: Point,
	moment: Moment,
	size: number,
	tones: Tones,
): void {
	let { frame, isHurt, pose, view } = moment;
	let up = !isHurt && (frame % 2 === 0 || pose === "signal") ? 1 : 0;
	let sides = view === "side" ? [-1] : [-1, 1];
	for (let side of sides) {
		let root: Point = [x + side * 1.5, y - 2];
		let tip = reach(root, side * (up === 1 ? 50 : 82), size);
		let low = reach(root, side * (up === 1 ? 105 : 128), size * 0.7);
		figure.draw(limb([root, low], 1.2, size * 0.24, tones));
		figure.draw(limb([root, tip], 1.2, size * 0.32, tones));
	}
	if (view === "side") {
		let tip = reach([x, y - 2], up === 1 ? -20 : -110, size * 0.85);
		figure.draw(limb([[x, y - 2], tip], 1.2, size * 0.26, tones));
	}
}

const SPRITE: Biped = {
	x: 20,
	feet: 32,
	leg: { length: 5, width: 1.1, apart: 1.5, tones: "sS", foot: "sS" },
	torso: { width: 4, height: 3.8, tones: "abc" },
	arm: { length: 5.4, width: 1, tones: "sS", hand: "sS" },
	neck: 5.6,
	style: "claw",
	back: (figure, at, moment) => drawWings(figure, at, moment, 12, "wzZ"),
	clothes: (figure, [x, y]) => {
		figure.draw(
			flat(
				[
					[x - 3, y],
					[x + 3, y],
					[x + 5.5, y + 5],
					[x + 2, y + 4],
					[x, y + 6],
					[x - 2, y + 4],
					[x - 5.5, y + 5],
				],
				"b",
			),
		);
		figure.mark(
			limb(
				[
					[x - 3, y + 1],
					[x - 3.5, y + 3],
				],
				0.6,
				0.6,
				"a",
			),
		);
	},
	head: (figure, [x, y], moment) => {
		let { isHurt, view } = moment;
		let side = view === "side" ? 1 : 0;
		figure.draw(
			limb(
				[
					[x - 1, y - 4],
					[x - 1, y - 8],
					[x + 2, y - 9],
				],
				1,
				0.8,
				"e",
			),
		);
		if (view === "up") {
			figure.draw(ball(x, y, 6, 5.6, "def"));
			return;
		}
		figure.draw(ball(x, y, 6, 5.4, "sS"));
		figure.draw(
			ball(x - side * 2, y - 2.4, 6.2, 3.4, "def"),
			ball(x - 4.6 - side, y + 0.5, 1.8, 3.6, "ef"),
			...(side === 0 ? [ball(x + 4.6, y + 0.5, 1.8, 3.6, "ef")] : [ball(x - 3, y, 3.4, 4, "ef")]),
		);
		figure.mark(ball(x + side * 2.6, y + 2, 3.8, 3.2, "s"));
		let eye = ["oo"];
		if (side === 1)
			figure.mark(pixels(isHurt ? eye : ["o", "x"], Math.round(x + 4), Math.round(y + 1)));
		else {
			figure.mark(
				pixels(isHurt ? eye : ["o", "x"], Math.round(x - 3), Math.round(y + 1)),
				pixels(isHurt ? eye : ["o", "x"], Math.round(x + 2), Math.round(y + 1)),
				pixels(["r"], Math.floor(x), Math.round(y + 3)),
			);
		}
	},
	held: (figure, hand, _angle, { thrust }) => {
		if (thrust === 0) return;
		let size = Math.abs(thrust) * 2.4;
		figure.mark(
			ball(hand[0], hand[1], size + 0.8, size + 0.8, "y"),
			ball(hand[0], hand[1], size, size, "w"),
		);
	},
};

/** The sprite, whose song strengthens the others. */
export const sprite: CreatureDrawing = {
	width: 40,
	height: 36,
	feet: [20, 32],
	shadow: 0.6,
	lift: 7,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(40, 36), SPRITE, moment),
	palettes: coatsOf(
		{
			a: "#ffc0e0",
			b: "#e068a8",
			c: "#983878",
			d: "#e8f880",
			e: "#98d048",
			f: "#508838",
			s: "#ffe8d0",
			S: "#e0a888",
			z: "#c8f4ff",
			Z: "#78c0e8",
			x: "#3878d0",
			r: "#d04858",
			y: "#fff080",
		},
		{ strong: { s: "#d8d8f0", S: "#9898c0", z: "#d0b0c8", Z: "#906888" }, rare: { x: "#a030a0" } },
	),
};
