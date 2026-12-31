/**
 * The siren, whose song reaches from afar. Part of the creatures of the ruins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";
import type { Point, Shape } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels } from "../figure";
import { drawHead, personAt } from "../human";

const SIREN: Biped = {
	...personAt([24, 27]),
	leg: { length: 0, width: 0, apart: 0, tones: "a", foot: "a" },
	torso: { width: 4.4, height: 4.6, tones: "sS" },
	arm: { length: 6.6, width: 1.3, tones: "sS", hand: "sS" },
	style: "claw",
	back: (figure, [x, y], { step, view }) => {
		let way = view === "side" ? -1 : 1;
		let end: Point = [x + way * (8 + step), y + 12];
		figure.draw(
			flat(
				[
					[end[0], end[1] - 1],
					[end[0] + way * 7, end[1] - 7],
					[end[0] + way * 5, end[1] - 1],
					[end[0] + way * 8, end[1] + 4],
				],
				"d",
			),
		);
		figure.draw(
			limb([[x, y + 2], [x - way * 1, y + 8], [x + way * 2, y + 12], end], 4.6, 1.6, "abc"),
		);
		figure.mark(pixels(["a.a", ".a.", "a.a"], x - 2, y + 6));
	},
	clothes: (figure, [x, y], { view }) => {
		if (view === "up") {
			figure.draw(
				ball(x, y - 1, 5.6, 6.5, "hhH"),
				flat(
					[
						[x - 5, y],
						[x + 5, y],
						[x + 3, y + 9],
						[x, y + 6],
						[x - 3, y + 9],
					],
					"H",
				),
			);
			return;
		}
		let side = view === "side" ? 1.5 : 0;
		figure.draw(
			ball(x - 2 + side, y - 0.5, 2, 1.8, "de"),
			ball(x + 2 + side, y - 0.5, 2, 1.8, "de"),
		);
	},
	head: (figure, [x, y], moment) => {
		drawHead(figure, [x, y], moment, "long");
		let isSide = moment.view === "side";
		figure.draw(
			flat(
				[
					[x - 3, y - 6],
					[x - 5, y - 11],
					[x - 1, y - 8],
					[x, y - 12],
					[x + 2, y - 8],
					[x + 5, y - 11],
					[x + 4, y - 6],
				],
				"e",
			),
		);
		figure.mark(pixels(["d"], x, y - 8));
		if (moment.view === "up" || moment.thrust === 0 || moment.isHurt) return;
		figure.mark(pixels(["oo", "rr", "oo"], x + (isSide ? 5 : -1), y + 4));
		let size = moment.thrust < 0 ? 0 : 1;
		for (let wave of [0, size]) {
			let far = 10 + wave * 4;
			let arc: Shape = (column, row) => {
				let [dx, dy] = [column - x, row - y - 5];
				let distance = Math.hypot(dx, dy);
				let isAhead = isSide ? dx > Math.abs(dy) * 1.6 : dy > Math.abs(dx) * 0.8;
				return isAhead && Math.abs(distance - far) < 0.7 ? "y" : null;
			};
			figure.mark(arc);
		}
	},
};

/** The siren, whose song reaches from afar. */
export const siren: CreatureDrawing = {
	width: 48,
	height: 42,
	feet: [24, 37],
	shadow: 0.9,
	lift: 3,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(48, 42), SIREN, moment),
	palettes: coatsOf(
		{
			a: "#80f0d0",
			b: "#28a8a0",
			c: "#186070",
			d: "#ffb8d0",
			e: "#e86898",
			f: "#983068",
			h: "#8858c8",
			l: "#d0a0ff",
			H: "#503088",
			s: "#ffe0d8",
			S: "#d898a8",
			x: "#2878a0",
			y: "#fff0a0",
			r: "#d03858",
		},
		{ strong: { s: "#b8c8e8", S: "#7080b0", h: "#404058", l: "#8088a8", H: "#282438" } },
	),
};
