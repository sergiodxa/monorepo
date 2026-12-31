/**
 * The archer of the frozen underworld. Part of the creatures of the frozen castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";
import type { Shape } from "../figure";

import { drawBiped, drawBow } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, reach, rod } from "../figure";
import { drawEyes, personAt } from "../human";

import { ICE } from "./ice";

const FROST_ARCHER: Biped = {
	...personAt([22, 36]),
	style: "shoot",
	arm: { length: 6.2, width: 1.6, tones: "abc", hand: "de" },
	back: (figure, [x, y], { view }) => {
		let way = view === "down" ? 1 : -1;
		figure.draw(rod([x + way * 2, y + 2], way * 28, 0, 11, 2, "kK"));
		let top = reach([x + way * 2, y + 2], way * 28, 11);
		figure.draw(limb([top, reach(top, way * 28, 4)], 1.6, 0.6, "ij"));
	},
	head: (figure, [x, y], moment) => {
		let { view } = moment;
		let isSide = view === "side";
		if (view === "up") {
			figure.draw(ball(x, y, 8.4, 7.6, "def"));
		} else {
			figure.draw(ball(x - (isSide ? 1 : 0), y, 8.4, 7.6, "def"));
			figure.draw(ball(x + (isSide ? 2.5 : 0), y + 1, isSide ? 5 : 5.6, 4.8, "n"));
			drawEyes(figure, [x + (isSide ? 3 : 0), y], moment, ["x.", "xx"], 1);
		}
		let fur: Shape[] = Array.from({ length: 9 }, (_, index) => {
			let at = reach([x + (isSide ? 1 : 0), y + 1], -120 + index * 30, isSide ? 6.6 : 7.4);
			return ball(at[0], at[1], 1.9, 1.9, "dde");
		});
		if (view !== "up") figure.mark(...fur);
		for (let side of isSide ? [-1] : [-1, 1]) {
			figure.draw(
				flat(
					[
						[x + side * 3, y - 6],
						[x + side * 6, y - 12],
						[x + side * 7.5, y - 4],
					],
					"d",
				),
			);
		}
	},
	clothes: (figure, [x, y]) => {
		figure.draw(...[-4, -1.4, 1.4, 4].map((place) => ball(x + place, y + 4, 1.9, 1.6, "de")));
		figure.mark(
			limb(
				[
					[x - 4, y - 3],
					[x + 3, y + 1],
				],
				0.7,
				0.7,
				"K",
			),
		);
	},
	held: (figure, hand, angle, { thrust }) =>
		drawBow(figure, hand, angle, Math.max(0, -thrust), 9, { wood: "jJ", string: "w", arrow: "i" }),
};

/** The archer of the frozen underworld. */
export const frostArcher: CreatureDrawing = {
	width: 44,
	height: 46,
	feet: [22, 36],
	shadow: 1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(44, 46), FROST_ARCHER, moment),
	palettes: coatsOf({
		...ICE,
		a: "#80a0d8",
		b: "#4c60a0",
		c: "#303868",
		d: "#ffffff",
		e: "#c8d8ec",
		f: "#8898c0",
		k: "#a87850",
		K: "#604030",
		n: "#28304c",
		x: "#58f0ff",
	}),
};
