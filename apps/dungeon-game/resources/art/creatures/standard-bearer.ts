/**
 * Whoever a spell of war calls to carry a standard: somebody in a red cloak over mail, with a long braid under a
 * band of bronze, and a banner taller than them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { hanging } from "../spells/war/planted";

import type { Biped } from "./biped";
import type { CreatureDrawing } from "./creature";
import type { Point } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, Figure, flat, limb, pixels, reach, rod } from "./figure";
import { drawHead, personAt } from "./human";

/** How far over the hand the bar of the standard is, and how far its foot is under it. */
const POLE = { bar: 25, foot: 10 } as const;

/** How far the standard leans out from the face of whoever carries it, in degrees. */
const LEANS = 9;

const BEARER: Biped = {
	...personAt([32, 56]),
	style: "cast",
	back: (figure, [x, y], { frame, step, view }) => {
		if (view === "down") {
			figure.draw(
				flat(
					[
						[x - 6.4, y - 4],
						[x + 6.4, y - 4],
						[x + 7.6 + step, y + 8],
						[x - 7.6 + step, y + 8],
					],
					"e",
				),
			);
			return;
		}
		let way = view === "side" ? -1 : 0;
		let sway = step + (frame % 2) * 0.6;
		figure.draw(
			flat(
				[
					[x + way * 2 - 5.4, y - 4.6],
					[x + way * 2 + 5.4, y - 4.6],
					[x + way * 4 + 7 + sway, y + 8.6],
					[x + way * 4 + sway, y + 7.4],
					[x + way * 4 - 7 + sway, y + 8.6],
				],
				"d",
			),
		);
		figure.mark(
			limb(
				[
					[x + way * 2 + 2, y - 2],
					[x + way * 4 + 3 + sway, y + 6.6],
				],
				1.4,
				1.8,
				"e",
			),
			limb(
				[
					[x + way * 2 - 5, y - 4],
					[x + way * 2 + 5, y - 4],
				],
				1.6,
				1.6,
				"wm",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		if (view === "up") return;
		let front = view === "side" ? 1.4 : 0;
		figure.mark(
			flat(
				[
					[x + front - 2.4, y - 3],
					[x + front + 2.4, y - 3],
					[x + front + 2.4, y + 4.4],
					[x + front - 2.4, y + 4.4],
				],
				"d",
			),
			flat(
				[
					[x + front + 0.6, y - 3],
					[x + front + 2.4, y - 3],
					[x + front + 2.4, y + 4.4],
					[x + front + 0.6, y + 4.4],
				],
				"e",
			),
			limb(
				[
					[x - 4.6, y + 1.8],
					[x + 4.6, y + 1.8],
				],
				0.8,
				0.8,
				"g",
			),
			ball(x + front, y + 1.8, 1.1, 1.1, "y"),
		);
		for (let side of view === "side" ? [0] : [-1, 1]) {
			figure.draw(ball(x + side * 5.2, y - 3.2, 2.7, 2, "wmm"));
		}
	},
	head: (figure, [x, y], moment) => {
		let { step, view } = moment;
		if (view === "side") {
			figure.draw(
				limb(
					[
						[x - 6, y + 2],
						[x - 8.4 - step * 0.5, y + 7],
						[x - 7.6 - step, y + 11],
					],
					1.7,
					1,
					"hH",
				),
			);
		}
		drawHead(figure, [x, y], moment, "swept");
		if (view === "up") {
			figure.draw(
				limb(
					[
						[x, y + 3],
						[x + step * 0.4, y + 9],
						[x + step, y + 14],
					],
					1.8,
					1,
					"hH",
				),
			);
		}
		let band = view === "side" ? [x - 5, x + 6] : [x - 6, x + 6];
		let row = Math.round(y - 1.5);
		figure.mark(
			limb(
				[
					[band[0]!, row],
					[band[1]!, row],
				],
				0.9,
				0.9,
				"yg",
			),
		);
		if (view !== "up")
			figure.mark(pixels(["r"], Math.round(x + (view === "side" ? 4 : -0.5)), row - 1));
		for (let side of view === "side" ? [-1] : [-1, 1]) {
			let from: Point = [x + side * (view === "side" ? 2 : 6.4), row];
			figure.draw(
				limb(
					[from, [from[0] + side * 2.6, row - 2.6], [from[0] + side * 3.4, row - 6]],
					1.3,
					0.5,
					"wm",
				),
			);
		}
	},
	held: (figure, hand, turned, { frame, isHurt, step, thrust, view }) => {
		let angle = view === "down" ? turned - LEANS : turned;
		figure.draw(rod(hand, angle, -POLE.foot, POLE.bar + 3, 0.8, "pP"));
		let bar = reach(hand, angle, POLE.bar);
		let sway = step * 1.8 + (frame % 2) * 1.4 - Math.max(0, thrust) * 4 + (isHurt ? 2 : 0);
		figure.draw(...hanging(bar, 0.94, sway, { light: "d", dark: "e", trim: "y" }));
		figure.draw(rod(bar, angle + 90, -7, 7, 0.8, "yg"));
		let tip = reach(hand, angle, POLE.bar + 3);
		let point = reach(hand, angle, POLE.bar + 9);
		let wing = (side: number): Point => reach(tip, angle + 90 * side, 2.2);
		figure.draw(flat([wing(-1), point, tip], "w"), flat([tip, point, wing(1)], "m"));
	},
};

/** Whoever carries the standard. */
export const standardBearer: CreatureDrawing = {
	width: 64,
	height: 60,
	feet: [32, 56],
	shadow: 1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(64, 60), BEARER, moment),
	palettes: coatsOf({
		w: "#f4ecf0",
		m: "#a89cb0",
		a: "#c8c4d8",
		b: "#8c88a4",
		c: "#585470",
		d: "#e84848",
		e: "#a82438",
		f: "#54344c",
		k: "#6c4438",
		K: "#442830",
		s: "#f8c8a0",
		S: "#d08c70",
		h: "#f0b048",
		H: "#b87030",
		l: "#ffd888",
		y: "#ffe090",
		g: "#c88838",
		p: "#a87848",
		P: "#684430",
		r: "#e84848",
		x: "#5c3010",
	}),
};
