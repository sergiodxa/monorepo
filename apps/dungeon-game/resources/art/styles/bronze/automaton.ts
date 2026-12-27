/**
 * The Automaton: a drum of bronze plates on two short legs, a crest over a single eye, two fists like anvils, and
 * the key on its back that never leaves it. The key turns while it winds itself up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, Figure, flat, limb, reach } from "../../creatures/figure";

/** One of the two wings of the key, from its middle outwards. */
function drawPaddle(figure: Figure, [x, y]: Point, angle: number, wide: number): void {
	let near = reach([x, y], angle, 2);
	let far = reach([x, y], angle, 10.5);
	let across = (at: Point, by: number) => reach(at, angle + 90, by);
	figure.draw(
		flat([across(near, 1.4), across(far, wide), across(far, -wide), across(near, -1.4)], "a"),
	);
	figure.mark(limb([reach([x, y], angle, 5.5), reach([x, y], angle, 8.4)], 0.9, 0.9, "c"));
}

/** The key on its back, which turns while it winds itself up: whole from behind, and past its shoulder from the front. */
function drawKey(figure: Figure, [x, y]: Point, { frame, isTired, view }: Moment): void {
	let isTurned = isTired && frame % 2 === 1;
	if (view === "side") {
		figure.draw(
			limb(
				[
					[x - 6, y - 2],
					[x - 13, y - 2],
				],
				1.5,
				1.5,
				"bc",
			),
		);
		let wide = isTurned ? 1.2 : 4;
		for (let angle of [0, 180]) drawPaddle(figure, [x - 14, y - 2], angle - 8, wide);
		return;
	}
	let angle = isTurned ? 118 : 52;
	if (view === "down") {
		drawPaddle(figure, [x + 3, y - 6], isTurned ? 24 : 44, 4);
		return;
	}
	for (let turn of [angle, angle + 180]) drawPaddle(figure, [x, y - 1], turn, 4);
	figure.draw(ball(x, y - 1, 2.8, 2.8, "bc"));
}

/** A fist as large as its head, with its knuckles riveted. */
function drawFist(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x - 5, y - 4],
				[x + 5, y - 4],
				[x + 5.6, y + 4],
				[x - 5.6, y + 4],
			],
			"b",
		),
		flat(
			[
				[x - 5, y - 4],
				[x + 5, y - 4],
				[x + 5.2, y - 1.6],
				[x - 5.2, y - 1.6],
			],
			"a",
		),
		flat(
			[
				[x - 5.4, y + 2],
				[x + 5.4, y + 2],
				[x + 5.6, y + 4],
				[x - 5.6, y + 4],
			],
			"c",
		),
	);
	for (let across of [-3, 0, 3]) figure.mark(ball(x + across, y + 0.4, 0.8, 0.8, "o"));
}

const BUILD: Biped = {
	x: 34,
	feet: 48,
	leg: { length: 7, width: 2.4, apart: 4.4, tones: "gG", foot: "bc" },
	torso: { width: 8.6, height: 9, tones: "abc" },
	arm: { length: 10.5, width: 2, tones: "gG", hand: "gG" },
	shoulders: 9.4,
	neck: 6,
	style: "claw",
	back: (figure, at, moment) => drawKey(figure, at, moment),
	clothes: (figure, [x, y], { isBare, isTired, thrust, view }) => {
		for (let down of [-4.6, 4.6])
			figure.mark(
				limb(
					[
						[x - 8, y + down],
						[x + 8, y + down],
					],
					0.7,
					0.7,
					"c",
				),
			);
		if (view === "up") return;
		let heart = x + (view === "side" ? 3 : 0);
		if (isBare) {
			figure.draw(
				flat(
					[
						[heart - 6, y - 5],
						[heart + 2, y - 6],
						[heart + 6, y - 1],
						[heart + 4, y + 6],
						[heart - 4, y + 5],
					],
					"G",
				),
			);
			for (let [across, down, size] of [
				[-2, -1, 3],
				[2.4, 2, 2.4],
			] as const)
				figure.mark(
					ball(heart + across, y + down, size, size, "b"),
					ball(heart + across, y + down, size * 0.4, size * 0.4, "o"),
				);
			return;
		}
		figure.draw(ball(heart, y, 4.4, 4.4, "de"));
		figure.mark(ball(heart, y, 3, 3, "w"));
		let angle = isTired ? 200 : thrust * 90;
		let turn = ((angle - 90) * Math.PI) / 180;
		figure.mark(
			limb(
				[
					[heart, y],
					[heart + Math.cos(turn) * 2.8, y + Math.sin(turn) * 2.8],
				],
				0.6,
				0.5,
				"r",
			),
		);
	},
	head: (figure, [x, y], { isHurt, isTired, view }) => {
		let way = view === "side" ? 1 : 0;
		if (view === "side")
			figure.draw(
				flat(
					[
						[x - 8, y - 1],
						[x - 6, y - 10],
						[x + 1, y - 12],
						[x + 6, y - 7],
						[x, y - 4],
					],
					"e",
				),
			);
		else {
			figure.draw((column, row) =>
				row < y - 1 ? ball(x, y - 1, 12, 12, "de")(column, row) : null,
			);
			for (let angle of [-58, -30, 0, 30, 58])
				figure.mark(
					limb([reach([x, y - 1], angle, 7), reach([x, y - 1], angle, 11)], 0.5, 0.5, "f"),
				);
		}
		figure.draw(
			ball(x, y - 1, 6.4, 6, "abc"),
			flat(
				[
					[x - 6.4, y - 1],
					[x + 6.4, y - 1],
					[x + 5.6, y + 5],
					[x - 5.6, y + 5],
				],
				"b",
			),
		);
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x - 4 + way * 2, y - 0.4],
					[x + 4.4 + way, y - 0.4],
				],
				2,
				2,
				"o",
			),
		);
		if (isHurt)
			figure.mark(
				limb(
					[
						[x - 1 + way, y - 0.4],
						[x + 2 + way, y - 0.4],
					],
					0.6,
					0.6,
					"x",
				),
			);
		else figure.mark(ball(x + way * 2, y - 0.4, isTired ? 1 : 1.9, isTired ? 0.7 : 1.7, "x"));
		for (let across of [-2.4, 0, 2.4])
			figure.mark(
				limb(
					[
						[x + across + way, y + 2.8],
						[x + across + way, y + 4.4],
					],
					0.5,
					0.5,
					"o",
				),
			);
	},
	held: drawFist,
	other: drawFist,
};

/** The Automaton. */
export const AUTOMATON: StyleCreature = {
	head: 44,
	drawing: {
		width: 68,
		height: 56,
		feet: [34, 48],
		shadow: 1.5,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(68, 56), BUILD, moment),
		palettes: coatsOf({
			a: "#ffdc98",
			b: "#cc8c48",
			c: "#7c4c34",
			d: "#8ce0c0",
			e: "#4c9c8c",
			f: "#2c5c60",
			g: "#5c4c50",
			G: "#38303c",
			w: "#ffffff",
			r: "#c83c30",
			x: "#80fff0",
		}),
	},
};
