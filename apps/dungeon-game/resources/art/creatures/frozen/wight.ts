/**
 * The crowned wight. Part of the creatures of the frozen castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, pixels, reach, rod } from "../figure";
import { drawSkull, personAt } from "../human";

import { ICE } from "./ice";

const WIGHT: Biped = {
	...personAt([24, 40]),
	leg: { length: 4, width: 2, apart: 2.4, tones: "bc", foot: "sS" },
	torso: { width: 6, height: 6.4, tones: "abc" },
	arm: { length: 7.4, width: 1.8, tones: "abc", hand: "sS" },
	neck: 6.6,
	style: "cast",
	back: (figure, [x, y], { frame, step, view }) => {
		let back = view === "side" ? -4 : 0;
		let wave = frame % 2 === 0 ? 1 : 0;
		figure.draw(
			flat(
				[
					[x - 5, y - 6],
					[x + 5 + back, y - 6],
					[x + 10 + back * 1.6, y + 9 + step],
					[x + 6 + back, y + 7 + wave],
					[x + 3 + back, y + 10],
					[x + back, y + 8 - wave],
					[x - 3 + back * 0.5, y + 10],
					[x - 6 + back * 0.5, y + 7 + wave],
					[x - 10 + back * 0.3, y + 9 - step],
				],
				"e",
			),
			flat(
				[
					[x + 2 + back, y - 5],
					[x + 5 + back, y - 6],
					[x + 10 + back * 1.6, y + 9 + step],
					[x + 6 + back, y + 7],
				],
				"f",
			),
		);
		figure.draw(
			ball(x - 5, y - 6, 2.8, 2.2, "dde"),
			ball(x + 5 + back * 0.5, y - 6, 2.8, 2.2, "dde"),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		figure.draw(
			flat(
				[
					[x - 5, y + 1],
					[x + 5, y + 1],
					[x + 7, y + 9],
					[x + 2, y + 8],
					[x - 2, y + 9],
					[x - 7, y + 8],
				],
				"b",
			),
		);
		figure.mark(
			flat(
				[
					[x + 2, y + 2],
					[x + 5, y + 2],
					[x + 7, y + 9],
					[x + 3, y + 8],
				],
				"c",
			),
		);
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x - 4, y - 3],
					[x, y],
					[x + 4, y - 3],
				],
				0.7,
				0.7,
				"g",
			),
			pixels(["ggg", "gxg", ".g."], x - 1, y),
			limb(
				[
					[x - 6, y + 7],
					[x + 6, y + 7],
				],
				0.6,
				0.6,
				"G",
			),
		);
	},
	head: (figure, [x, y], moment) => {
		drawSkull(figure, [x, y], moment);
		figure.draw(
			flat(
				[
					[x - 6, y - 3],
					[x - 7.5, y - 10],
					[x - 3.5, y - 6.5],
					[x, y - 12],
					[x + 3.5, y - 6.5],
					[x + 7.5, y - 10],
					[x + 6, y - 3],
				],
				"g",
			),
			flat(
				[
					[x + 2, y - 3],
					[x + 4, y - 6],
					[x + 7.5, y - 10],
					[x + 6, y - 3],
				],
				"G",
			),
		);
		figure.mark(
			pixels(["j"], x - 0.5, y - 6),
			pixels(["j"], x - 5, y - 5),
			pixels(["j"], x + 4, y - 5),
		);
	},
	held: (figure, hand, angle, { thrust }) => {
		figure.draw(rod(hand, angle, -8, 9, 0.9, "kK"));
		let top = reach(hand, angle, 12);
		if (thrust !== 0)
			figure.mark(ball(top[0], top[1], 5.5, 5.5, "J"), ball(top[0], top[1], 4.4, 4.4, "j"));
		figure.draw(
			limb(
				curve([
					[top[0] - 1, top[1] + 4],
					[top[0] - 4, top[1]],
					[top[0] - 1, top[1] - 4],
				]),
				0.8,
				0.6,
				"gG",
			),
		);
		figure.draw(
			flat(
				[
					[top[0], top[1] - 4],
					[top[0] + 3, top[1]],
					[top[0], top[1] + 4],
					[top[0] - 2.4, top[1]],
				],
				"j",
			),
			flat(
				[
					[top[0], top[1] - 4],
					[top[0], top[1]],
					[top[0] - 2.4, top[1]],
				],
				"i",
			),
		);
	},
};

/** The crowned wight. */
export const wight: CreatureDrawing = {
	width: 50,
	height: 52,
	feet: [24, 40],
	shadow: 1.1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(50, 52), WIGHT, moment),
	palettes: coatsOf(
		{
			...ICE,
			a: "#8888b8",
			b: "#505084",
			c: "#303058",
			d: "#f0f4ff",
			e: "#385098",
			f: "#243060",
			g: "#ffe080",
			G: "#b87830",
			k: "#887088",
			K: "#504058",
			s: "#e8e8d8",
			S: "#a0a0b0",
			x: "#50e8ff",
		},
		{
			strong: { a: "#807090", b: "#4c3c5c", c: "#2c2440", d: "#c8b0b8" },
			rare: { d: "#ffffff" },
			"rare-strong": { d: "#ffffff" },
		},
	),
};
