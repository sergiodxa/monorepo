/**
 * The golem of the forge. Part of the creatures of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { FIRE } from "./fire";

const GOLEM: Biped = {
	x: 29,
	feet: 42,
	leg: { length: 7, width: 3.4, apart: 4.6, tones: "bc", foot: "bc" },
	torso: { width: 9.5, height: 8, tones: "abc" },
	arm: { length: 11, width: 3, tones: "abc", hand: "abc" },
	shoulders: 10.5,
	neck: 4.6,
	style: "claw",
	clothes: (figure, [x, y], { isBare, thrust, view }) => {
		figure.mark(pixels(["cc..", ".cc.", "..c."], x - 7, y - 1), pixels(["aa"], x + 3, y - 6));
		if (view === "up") {
			figure.mark(
				limb(
					[
						[x - 3, y - 4],
						[x, y],
						[x - 2, y + 4],
					],
					0.7,
					0.7,
					"r",
				),
			);
			return;
		}
		let heart = x + (view === "side" ? 4 : 0);
		let glow = 2 + Math.abs(thrust) * 1.2 + (isBare ? 1.4 : 0);
		if (isBare)
			figure.draw(
				flat(
					[
						[heart - 6, y - 4],
						[heart - 1, y - 5],
						[heart + 5, y - 3],
						[heart + 6, y + 3],
						[heart + 1, y + 6],
						[heart - 5, y + 4],
					],
					"R",
				),
			);
		figure.mark(
			limb(
				[
					[heart - 5, y - 3],
					[heart, y + 1],
					[heart - 2, y + 6],
				],
				0.7,
				0.7,
				"r",
			),
			limb(
				[
					[heart, y + 1],
					[heart + 5, y - 2],
				],
				0.7,
				0.7,
				"r",
			),
			ball(heart, y + 1, glow + 0.8, glow + 0.8, "r"),
			ball(heart, y + 1, glow, glow, "y"),
			ball(heart, y + 1, glow * 0.5, glow * 0.5, "w"),
		);
	},
	head: (figure, [x, y], moment) => {
		let { view } = moment;
		figure.draw(
			flat(
				[
					[x - 5, y + 4],
					[x - 6, y - 2],
					[x - 3, y - 6],
					[x + 3, y - 6],
					[x + 6, y - 2],
					[x + 5, y + 4],
				],
				"b",
			),
			flat(
				[
					[x - 5, y - 1],
					[x - 3, y - 5],
					[x + 2, y - 5],
					[x, y - 2],
				],
				"a",
			),
			flat(
				[
					[x + 5, y - 1],
					[x + 4, y + 4],
					[x - 3, y + 4],
				],
				"c",
			),
		);
		if (view === "up") return;
		let at: Point = [x + (view === "side" ? 1 : 0), y - 1];
		drawEyes(figure, at, moment, ["ooo", "oxx"], 1);
	},
	held: (figure, hand) => drawFist(figure, hand),
	other: (figure, hand) => drawFist(figure, hand),
};

/** A fist of stone, with an ember between its stones. */
function drawFist(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y, 4.6, 4.3, "abc"));
	figure.mark(pixels(["r.r"], x - 1.5, y + 1));
}

/** The golem of the forge. */
export const golem: CreatureDrawing = {
	width: 58,
	height: 48,
	feet: [29, 42],
	shadow: 1.8,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(58, 48), GOLEM, moment),
	palettes: coatsOf(
		{ ...FIRE, a: "#a89890", b: "#6c5c60", c: "#403840", x: "#ffd048" },
		{
			strong: { a: "#8890b0", b: "#4c5478", c: "#2c3050" },
			rare: { w: "#ffffff", y: "#ffa8f0", r: "#e058c8", R: "#983098" },
			"rare-strong": { w: "#ffffff", y: "#fff0a0", r: "#ffb040", R: "#a85820" },
		},
	),
};
