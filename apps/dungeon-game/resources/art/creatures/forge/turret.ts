/**
 * The bronze head of the forge, fixed to its pedestal. Part of the creatures of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";

import { flip } from "../../sprite";
import { coatsOf } from "../creature";
import { Figure, ball, choose, flat, limb, pixels, reach } from "../figure";
import { drawEyes } from "../human";

import { FIRE } from "./fire";

/** The turret: a bronze lion's head on a pedestal, whose mouth sparkles before it spits lightning. */
function drawTurret(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, thrust, view } = moment;
	let figure = new Figure(40, 44);
	let x = 20;
	let isBroken = pose === "fall" && frame === 1;
	let glow = choose(0, [thrust < 0, -thrust], [thrust > 0, 1.4]);
	figure.draw(
		flat(
			[
				[x - 9, 33],
				[x + 9, 33],
				[x + 11, 39],
				[x - 11, 39],
			],
			"h",
		),
		flat(
			[
				[x + 3, 33],
				[x + 9, 33],
				[x + 11, 39],
				[x + 4, 39],
			],
			"H",
		),
	);
	figure.draw(
		flat(
			[
				[x - 7, 26],
				[x + 7, 26],
				[x + 7, 33],
				[x - 7, 33],
			],
			"h",
		),
		flat(
			[
				[x + 2, 26],
				[x + 7, 26],
				[x + 7, 33],
				[x + 2, 33],
			],
			"H",
		),
	);
	figure.mark(
		limb(
			[
				[x - 6, 27.5],
				[x, 27.5],
			],
			0.5,
			0.5,
			"g",
		),
		limb(
			[
				[x - 9, 34.5],
				[x + 1, 34.5],
			],
			0.5,
			0.5,
			"g",
		),
	);
	if (isBroken) {
		figure.draw(
			flat(
				[
					[x - 7, 26],
					[x - 3, 22],
					[x, 27],
					[x + 4, 24],
					[x + 7, 28],
					[x + 7, 30],
					[x - 7, 30],
				],
				"b",
			),
		);
		figure.draw(ball(x + 10, 36, 5, 4, "abc"), ball(x - 11, 37, 3.6, 2.6, "bc"));
		figure.mark(pixels(["o.o", ".o.", "o.o"], x + 8, 34));
		return figure;
	}
	let kick = thrust > 0 ? 2 : 0;
	let y = 16 + choose(0, [isHurt, 1], [isTired, 2]);
	let isSide = view === "side";
	let cx = isSide ? x - 1 - kick + (isHurt ? -1 : 0) : x;
	let cy = view === "up" ? y + kick : y - (isSide ? 0 : kick);
	figure.head([x, 27], () => {
		let petals = Array.from({ length: 10 }, (_, index) => {
			let at = reach([cx - (isSide ? 2 : 0), cy], index * 36 + 18, isSide ? 9 : 10);
			return ball(at[0], at[1], 3.6, 3.6, index % 2 === 0 ? "ef" : "de");
		});
		figure.draw(...petals, ball(cx - (isSide ? 2 : 0), cy, 9, 9.5, "ef"));
		if (view === "up") {
			figure.draw(ball(cx, cy, 7, 7, "abc"));
			figure.mark(ball(cx, cy, 3.4, 3.4, "c"), ball(cx, cy, 2, 2, "b"));
			if (glow > 0)
				figure.mark(ball(cx, cy, 2 + glow, 2 + glow, "r"), ball(cx, cy, 1 + glow, 1 + glow, "y"));
			return;
		}
		for (let side of isSide ? [0] : [-1, 1])
			figure.draw(ball(cx + side * 6, cy - 7, 2.4, 2.4, "ab"));
		figure.draw(ball(cx, cy, 7.4, 7, "abc"));
		if (isSide) {
			figure.draw(
				limb(
					[
						[cx + 3, cy],
						[cx + 9, cy],
					],
					3,
					2.6,
					"ab",
				),
				limb(
					[
						[cx + 3, cy + 6],
						[cx + 9, cy + 6.6],
					],
					1.6,
					1.4,
					"bc",
				),
			);
			figure.mark(ball(cx + 7.5, cy + 3.6, 3, 1.6, "o"));
			if (glow > 0)
				figure.mark(
					ball(cx + 7.5, cy + 3.8, 2.4 + glow, 1 + glow * 0.8, "r"),
					ball(cx + 8, cy + 3.8, 1.4 + glow, 0.6 + glow * 0.6, "y"),
				);
			figure.mark(pixels(["oo"], cx + 9, cy - 2));
		} else {
			figure.draw(ball(cx, cy + 3, 5, 4.4, "abc"));
			figure.mark(ball(cx, cy + 4, 3, 2.6, "o"));
			if (glow > 0)
				figure.mark(
					ball(cx, cy + 4, 2 + glow, 1.6 + glow, "r"),
					ball(cx, cy + 4, 1.2 + glow, 1 + glow, "y"),
					ball(cx, cy + 4, glow, glow, "w"),
				);
			figure.mark(pixels(["oooo", ".oo."], cx - 2, cy - 1));
		}
		let eye = thrust === 0 ? ["ooo", ".x."] : ["oo.", "xxo"];
		drawEyes(figure, [cx + (isSide ? 2 : 0), cy - 4], moment, isSide ? eye : flip(flip(eye)), 1);
	});
	return figure;
}

/** The bronze head of the forge, fixed to its pedestal. */
export const turret: CreatureDrawing = {
	width: 40,
	height: 44,
	feet: [20, 39],
	shadow: 1.3,
	rest: null,
	draw: (moment) => drawTurret(moment.pose === "walk" ? { ...moment, frame: 0 } : moment),
	palettes: coatsOf({
		...FIRE,
		a: "#ffd888",
		b: "#c88838",
		c: "#784420",
		d: "#e0a050",
		e: "#a06028",
		f: "#603818",
		g: "#a8a0b0",
		h: "#6c6478",
		H: "#443c50",
		x: "#ff6030",
		w: "#ffffff",
		y: "#fff078",
		r: "#9878ff",
	}),
};
