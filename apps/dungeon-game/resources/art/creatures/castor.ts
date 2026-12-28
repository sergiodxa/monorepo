/**
 * Castor, brother of Pollux: fair curls under a white band with a star, a short blue tunic that leaves a shoulder
 * bare, and his fists always up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing } from "./creature";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { Figure, flat, limb, pixels } from "./figure";
import { drawHead, personAt } from "./human";

const PERSON = personAt([32, 43]);

const CASTOR: Biped = {
	...PERSON,
	torso: { width: 5.8, height: 5, tones: "abc" },
	arm: { length: 6.8, width: 1.9, tones: "sS", hand: "sS" },
	leg: { ...PERSON.leg, tones: "sS" },
	style: "box",
	clothes: (figure, [x, y], { view }) => {
		let side = { down: 1, side: 0, up: -1 }[view];
		if (side !== 0) {
			figure.mark(
				flat(
					[
						[x, y - 4.4],
						[x + side * 5, y - 4.4],
						[x + side * 5.4, y - 0.6],
					],
					"s",
				),
				limb(
					[
						[x - side * 1, y - 4.2],
						[x + side * 5, y + 0.4],
					],
					0.6,
					0.6,
					"w",
				),
			);
		}
		figure.mark(
			limb(
				[
					[x - 5, y + 2],
					[x + 5, y + 2],
				],
				0.9,
				0.9,
				"y",
			),
		);
		figure.mark(
			limb(
				[
					[x - 4.4, y + 4.6],
					[x + 4.4, y + 4.6],
				],
				0.5,
				0.5,
				"w",
			),
		);
	},
	head: (figure, [x, y], moment) => {
		drawHead(figure, [x, y], moment, "curly");
		let [left, top] = [Math.round(x - 8), Math.round(y - 7)];
		let { view } = moment;
		let band = {
			down: ["wwwwwwwwwwwwww"],
			side: ["wwwwwwwwwwwwww"],
			up: ["bwwwwwwwwwwwwb"],
		}[view];
		figure.mark(pixels(band, left + 1, top + 5));
		if (view === "up") {
			figure.mark(pixels(["ww", "bw", ".w"], left + 7, top + 6));
			return;
		}
		let star = [".y.", "yty", ".y."];
		figure.mark(pixels(star, left + (view === "side" ? 9 : 6), top + 4));
	},
};

/** Castor, who fights with his bare fists. */
export const castor: CreatureDrawing = {
	width: 64,
	height: 48,
	feet: [32, 43],
	shadow: 1,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(64, 48), CASTOR, moment),
	palettes: coatsOf({
		w: "#f8f4ff",
		b: "#5088e0",
		a: "#80b4f8",
		c: "#3058a8",
		y: "#f8c848",
		t: "#fffbe0",
		x: "#2c5ca8",
		s: "#f8cca4",
		S: "#d08c6c",
		h: "#f0b848",
		l: "#ffe494",
		H: "#b87830",
		k: "#a06838",
		K: "#684024",
	}),
};
