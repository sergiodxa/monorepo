/**
 * The marble warrior: a statue in a crested helmet that holds a round shield of bronze ahead of it, with the eyes of an
 * owl, and a short spear.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { aspis } from "../spells/protection/aspis";

import type { Biped } from "./biped";
import type { CreatureDrawing } from "./creature";
import type { Point } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, Figure, flat, limb, pixels, reach, rod } from "./figure";

/** The bronze of the shield. */
const BRONZE = { rim: "yYB", face: "YBB", sign: "y", pupil: "k" } as const;

/** Where the shield is seen from the side: ahead of the chest, and further ahead as it strikes. */
function aheadOf(thrust: number, step: number): Point {
	return [39 + thrust * 2, 36 - Math.abs(step) * 0.5];
}

const WARRIOR: Biped = {
	x: 32,
	feet: 50,
	leg: { length: 11, width: 2.4, apart: 3.6, tones: "abc", foot: "YB" },
	torso: { width: 6.8, height: 7, tones: "abc" },
	arm: { length: 10, width: 2, tones: "abc", hand: "abc" },
	neck: 8.4,
	style: "cast",
	clothes: (figure, [x, y], { step, view }) => {
		let flaps = [-4.4, -1.5, 1.5, 4.4];
		for (let flap of flaps) {
			let sway = step * 0.6;
			figure.draw(
				limb(
					[
						[x + flap, y + 4],
						[x + flap * 1.25 + sway, y + 9.4],
					],
					1.7,
					1.5,
					"bc",
				),
			);
		}
		figure.mark(
			limb(
				[
					[x - 6, y + 4.2],
					[x + 6, y + 4.2],
				],
				1,
				1,
				"YB",
			),
		);
		if (view === "up") {
			figure.mark(
				limb(
					[
						[x, y - 5],
						[x, y + 2],
					],
					0.5,
					0.5,
					"c",
				),
			);
			return;
		}
		figure.mark(
			limb(
				[
					[x - 4, y - 1.4],
					[x, y - 0.4],
					[x + 4, y - 1.4],
				],
				0.5,
				0.5,
				"c",
			),
		);
	},
	head: (figure, [x, y], { isHurt, isTired, step, view }) => {
		let isSide = view === "side";
		let sway = step * 0.6;
		if (isSide) {
			figure.draw(
				limb(
					[
						[x + 5, y - 8],
						[x, y - 10.6],
						[x - 6, y - 8.4],
						[x - 8.6 - sway, y - 2],
						[x - 8 - sway, y + 4],
					],
					2.4,
					1.6,
					"rRR",
				),
			);
		}
		figure.draw(ball(x, y, 6.2, 6.8, "abc"));
		figure.draw(
			flat(
				[
					[x - 6.4, y - 1],
					[x - 6.4, y + 6],
					[x - 2.4, y + 7],
					[x - 2.4, y - 1],
				],
				isSide ? "b" : "a",
			),
		);
		if (!isSide)
			figure.draw(
				flat(
					[
						[x + 2.4, y - 1],
						[x + 2.4, y + 7],
						[x + 6.4, y + 6],
						[x + 6.4, y - 1],
					],
					"c",
				),
			);
		if (view !== "up") {
			let lit = isHurt || isTired ? "c" : "y";
			let grid = isSide
				? ["kkkkk", `kk${lit}${lit}k`, "..kkk", "...kk"]
				: ["kkkkkkk", `k${lit}${lit}k${lit}${lit}k`, "..kkk..", "...k..."];
			figure.mark(pixels(grid, Math.round(x + (isSide ? 0.5 : -3.5)), Math.round(y - 1)));
		}
		figure.mark(
			limb(
				[
					[x - 6, y - 2.4],
					[x + 6, y - 2.4],
				],
				0.8,
				0.8,
				"YB",
			),
		);
		if (isSide) return;
		let tail = view === "up" ? 7 : -3.4;
		figure.draw(
			limb(
				[
					[x, y - 11.4],
					[x, y + tail],
				],
				2.2,
				view === "up" ? 1.8 : 1.4,
				"rR",
			),
		);
	},
	held: (figure, hand, angle, { step, thrust, view }) => {
		let out = Math.max(0, thrust) * 5;
		figure.draw(rod(hand, angle, -11 + out, 15 + out, 0.8, "pP"));
		let [foot, tip] = [reach(hand, angle, 14 + out), reach(hand, angle, 22 + out)];
		let wing = (side: number): Point => reach(reach(hand, angle, 16 + out), angle + 90 * side, 2.2);
		figure.draw(flat([foot, wing(-1), tip], "y"), flat([foot, tip, wing(1)], "Y"));
		if (view !== "side") return;
		let { body, marks } = aspis(aheadOf(thrust, step), 8.8, 0.62, BRONZE);
		figure.draw(...body);
		figure.mark(...marks);
	},
	other: (figure, [x, y], _angle, { view }) => {
		if (view === "side") return;
		let isBack = view === "up";
		let at: Point = [x + (isBack ? 1.5 : -1.5), y - 2.5];
		let { body, marks } = aspis(at, 8.4, 1, BRONZE);
		figure.draw(...body);
		if (isBack) figure.mark(ball(at[0], at[1], 3, 3, "BB"));
		else figure.mark(...marks);
	},
};

/** The warrior of marble. */
export const marbleWarrior: CreatureDrawing = {
	width: 64,
	height: 54,
	feet: [32, 50],
	shadow: 1.1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(64, 54), WARRIOR, moment),
	palettes: coatsOf({
		a: "#fcf8f8",
		b: "#ccc4d0",
		c: "#8c84a0",
		k: "#2c2038",
		y: "#ffe8a0",
		Y: "#e8b040",
		B: "#985c2c",
		r: "#5c88d8",
		R: "#34509c",
		p: "#a87848",
		P: "#684430",
	}),
};
