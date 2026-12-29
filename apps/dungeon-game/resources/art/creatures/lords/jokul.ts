/**
 * Jokul, the lord of ice: an old glacier that got up. Snow lies on its shoulders, its beard is a fall of icicles and
 * the peak of a mountain is its helmet. It strikes with a pillar of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Figure as FigureOf, Point } from "../figure";

import { drawBiped } from "../biped";
import { canvasOf } from "../bosses/great";
import { coatsOf } from "../creature";
import { ball, choose, flat, limb, reach } from "../figure";
import { drawEyes } from "../human";

import { isRaising } from "./parts";

const CANVAS = { width: 144, height: 130, feet: [70, 112], scale: 1.25 } as const;
const { figure: blank, size } = canvasOf(CANVAS);
const FEET: Point = [...CANVAS.feet];

/** Snow heaped along a line, with the shade under it. */
function drawSnow(
	figure: FigureOf,
	places: ReadonlyArray<readonly [x: number, y: number, size: number]>,
): void {
	figure.draw(...places.map(([x, y, size]) => ball(x, y, size * 1.3, size, "wwd")));
}

/** The plates of its body: clear faces over the dark inside of the ice. */
function drawClothes(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { phase, view } = moment;
	let isSide = view === "side";
	let wide = isSide ? 15 : 19;
	figure.draw(
		flat(
			[
				[x - wide, y - 13],
				[x + wide, y - 13],
				[x + wide + 2, y + 3],
				[x + wide * 0.6, y + 16],
				[x - wide * 0.6, y + 16],
				[x - wide - 2, y + 3],
			],
			"b",
		),
		flat(
			[
				[x + wide * 0.2, y - 13],
				[x + wide, y - 13],
				[x + wide + 2, y + 3],
				[x + wide * 0.6, y + 16],
				[x + 2, y + 16],
				[x + 6, y + 2],
			],
			"c",
		),
		flat(
			[
				[x - wide, y - 13],
				[x - 3, y - 13],
				[x - 6, y],
				[x - wide - 2, y + 3],
			],
			"a",
		),
	);
	figure.mark(
		limb(
			[
				[x - 6, y],
				[x + 6, y + 2],
				[x + 2, y + 15],
			],
			0.7,
			0.7,
			"a",
		),
		limb(
			[
				[x - 6, y],
				[x - 9, y + 15],
			],
			0.7,
			0.7,
			"c",
		),
	);
	if (phase > 0 && view !== "up")
		figure.mark(
			flat(
				[
					[x - 2, y + 3],
					[x + 4, y + 8],
					[x, y + 14],
					[x - 6, y + 8],
				],
				phase > 1 ? "w" : "e",
			),
			limb(
				[
					[x - 12, y - 6],
					[x - 8, y + 2],
					[x - 13, y + 6],
				],
				0.9,
				0.7,
				"e",
			),
			limb(
				[
					[x + 11, y - 4],
					[x + 8, y + 3],
					[x + 12, y + 8],
				],
				0.9,
				0.7,
				"e",
			),
		);
	figure.draw(
		...[-0.8, -0.4, 0, 0.4, 0.8].map((share, index) =>
			flat(
				[
					[x + share * wide - 4, y + 12],
					[x + share * wide + 4, y + 12],
					[x + share * wide * 1.05, y + 21 + (index % 2) * 4],
				],
				index % 2 === 0 ? "a" : "e",
			),
		),
	);
	for (let side of isSide ? [0] : [-1, 1]) {
		let [sx, sy] = [x + side * 19, y - 13];
		figure.draw(
			flat(
				[
					[sx - 10, sy + 4],
					[sx - 7 + side * 2, sy - 13],
					[sx - 1, sy - 2],
				],
				"a",
			),
			flat(
				[
					[sx - 4, sy + 2],
					[sx + 1 + side * 4, sy - 20 - phase * 2],
					[sx + 5, sy + 2],
				],
				"b",
			),
			flat(
				[
					[sx + 1, sy + 4],
					[sx + 8 + side * 2, sy - 10],
					[sx + 10, sy + 5],
				],
				"c",
			),
		);
		drawSnow(figure, [
			[sx - 7, sy + 1, 5],
			[sx + 7, sy + 1, 5],
			[sx, sy, 6.4],
		]);
	}
}

/** Its head: a mountain for a helmet, snow for brows and a beard of icicles down to its belt. */
function drawHead(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { frame, isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let face = x + (isSide ? 4 : 0);
	figure.draw(ball(x, y, 12, 11, "ssS"));
	if (view !== "up") {
		let gape = choose(0, [thrust > 0 || isRaising(moment), 3], [isHurt || isTired, 1.8]);
		figure.draw(
			...[-10, -5, 0, 5, 10].map((across, index) =>
				flat(
					[
						[face + across - 4, y + 4],
						[face + across + 4, y + 4],
						[face + across * 0.8 + (frame % 2) * 0.6, y + [16, 23, 28, 22, 15][index]!],
					],
					index % 2 === 0 ? "a" : "e",
				),
			),
		);
		drawSnow(figure, [
			[face - 5, y + 4, 3.4],
			[face + 5, y + 4, 3.4],
		]);
		if (gape > 0) figure.mark(ball(face, y + 7, 3.6, gape, "o"));
		figure.draw(ball(face + (isSide ? 4 : 0), y + 1, 3.4, 2.6, "sS"));
		drawEyes(figure, [face + (isSide ? 0.6 : 0), y - 3], moment, ["xxx", "xxx"], 3);
		for (let side of isSide ? [1] : [-1, 1])
			figure.draw(
				limb(
					[
						[face + side * 2, y - 4],
						[face + side * 11, y - 7],
					],
					2.2,
					1.7,
					"wd",
				),
			);
	}
	figure.draw(
		flat(
			[
				[x - 14, y - 4],
				[x - 11, y - 14],
				[x - 7, y - 12],
				[x - 3, y - 27],
				[x + 2, y - 21],
				[x + 5, y - 24],
				[x + 10, y - 12],
				[x + 14, y - 4],
			],
			"b",
		),
		flat(
			[
				[x + 1, y - 5],
				[x + 2, y - 21],
				[x + 5, y - 24],
				[x + 10, y - 12],
				[x + 14, y - 4],
			],
			"c",
		),
		flat(
			[
				[x - 14, y - 4],
				[x - 11, y - 14],
				[x - 7, y - 12],
				[x - 6, y - 5],
			],
			"a",
		),
	);
	figure.mark(
		flat(
			[
				[x - 6.4, y - 16],
				[x - 3, y - 27],
				[x + 2, y - 21],
				[x, y - 17],
				[x - 3, y - 19],
			],
			"w",
		),
	);
	drawSnow(figure, [
		[x - 10, y - 5, 3.6],
		[x + 10, y - 5, 3.6],
		[x, y - 5.6, 4.4],
	]);
}

const LORD: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 12, width: 7, apart: 11, tones: "abc", foot: "bc" },
	torso: { width: 19, height: 16, tones: "abc" },
	arm: { length: 20, width: 6, tones: "abc", hand: "ab" },
	shoulders: 21,
	neck: 13,
	style: "swing",
	lifts: (moment) => (isRaising(moment) ? { elbow: [11, 0], hand: [14, -18] } : null),
	clothes: drawClothes,
	head: drawHead,
	held: (figure, hand, angle, { phase }) => {
		let at = (along: number, across = 0): Point =>
			reach(reach(hand, angle, along), angle + 90, across);
		figure.draw(
			flat([at(-9, -2), at(-9, 2), at(14, 6), at(27, 7), at(35, 1), at(28, -6), at(14, -6)], "b"),
			flat([at(-9, 0), at(-9, 2), at(14, 6), at(27, 7), at(35, 1), at(14, 1)], "c"),
			flat([at(6, -4), at(14, -6), at(26, -5), at(20, -2)], "a"),
		);
		if (phase > 0)
			figure.draw(
				flat([at(15, 6), at(19, 14), at(23, 6)], "e"),
				flat([at(17, -6), at(23, -14), at(26, -6)], "e"),
			);
	},
};

/** The lord of ice. */
export const JOKUL: StyleCreature = {
	head: 95,
	drawing: {
		...size,
		shadow: 2.8,
		rest: "flat",
		extras: ["drink"],
		draw: (moment) => drawBiped(blank(), LORD, moment),
		palettes: coatsOf({
			a: "#c8f0fc",
			b: "#70b4e0",
			c: "#40709c",
			d: "#c0d0ec",
			e: "#90e8f8",
			f: "#3c5890",
			s: "#90a8d8",
			S: "#6070a8",
			x: "#ffffff",
		}),
	},
};
