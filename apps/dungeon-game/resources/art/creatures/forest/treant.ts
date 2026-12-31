/**
 * The walking tree of the buried forest. Part of the creatures of the forest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels, reach, rod } from "../figure";
import { drawEyes } from "../human";

/** The treant's crown: leaves in clumps, with a broken branch. */
function drawCrown(figure: Figure, [x, y]: Point, { isHurt, view }: Moment): void {
	figure.draw(
		limb(
			[
				[x + 5, y - 2],
				[x + 8, y - 9],
				[x + 11, y - 11],
			],
			1.4,
			0.8,
			"bc",
		),
	);
	figure.draw(
		ball(x - 8, y + 1, 5, 4.4, "def"),
		ball(x + 8, y + 1, 5, 4.4, "def"),
		ball(x - 4, y - 4, 6, 5, "def"),
		ball(x + 4, y - 4, 6, 5, "def"),
		ball(x, y, 8, 4.6, "def"),
	);
	figure.mark(
		pixels(["d.d", ".d."], x - 9, y - 1),
		pixels(["f.f", ".f."], x + 4, y - 1),
		pixels(["f.f", ".f."], x - 2, y - 5),
		pixels(["rr", "rr"], x - 5, y - 6),
		pixels(["rr", "rr"], x + 7, y + 1),
	);
	if (isHurt && view !== "up") figure.mark(pixels(["d"], x - 12, y + 5));
}

/** The treant's face, hollowed in its trunk, and the grain of its bark. */
function drawBark(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isBare, isHurt, thrust, view } = moment;
	if (isBare) {
		figure.mark(
			flat(
				[
					[x - 6, y - 4],
					[x + 5, y - 5],
					[x + 6, y + 3],
					[x + 3, y + 7],
					[x + 1, y + 5],
					[x - 3, y + 8],
					[x - 6, y + 3],
				],
				"h",
			),
			flat(
				[
					[x + 3, y - 4],
					[x + 6, y - 4],
					[x + 6, y + 3],
					[x + 3, y + 6],
				],
				"a",
			),
		);
	}
	figure.mark(
		limb(
			[
				[x - 4.5, y + 2],
				[x - 4, y + 6],
			],
			0.5,
			0.5,
			"c",
		),
		limb(
			[
				[x + 4, y - 3],
				[x + 4.5, y + 5],
			],
			0.5,
			0.5,
			"f",
		),
	);
	if (view === "up") {
		figure.mark(ball(x, y + 1, 2.4, 3, "c"), ball(x, y + 1, 1.3, 1.8, "b"));
		return;
	}
	let face = view === "side" ? x + 3 : x;
	let eye = isHurt ? ["....", "oooo"] : ["ooo.", "oxxo", ".oo."];
	drawEyes(figure, [view === "side" ? x + 1 : x, y - 3], { ...moment, isHurt: false }, eye, 1);
	let mouth = thrust === 0 ? ["oooo", ".oo."] : ["oooooo", "oooooo", ".oooo."];
	figure.mark(pixels(mouth, Math.round(face - mouth[0]!.length / 2), Math.round(y + 2)));
}

const TREANT: Biped = {
	x: 24,
	feet: 42,
	leg: { length: 5, width: 2.6, apart: 4.4, tones: "bc", foot: "bc" },
	torso: { width: 7, height: 9, tones: "abc" },
	arm: { length: 11, width: 1.9, tones: "abc", hand: "bc" },
	shoulders: 8.5,
	neck: 5,
	style: "claw",
	head: drawCrown,
	clothes: drawBark,
	held: drawTwigs,
	other: (figure, hand, angle, moment) => drawTwigs(figure, hand, -angle, moment, -1),
};

/** The fingers of a branch. */
function drawTwigs(figure: Figure, hand: Point, angle: number, { view }: Moment, side = 1): void {
	let turn = view === "side" ? angle : angle * side;
	figure.draw(
		...[-38, 0, 38].map((spread) => rod(hand, turn + spread, 1, 5, 0.75, "bc")),
		ball(hand[0], hand[1], 2.3, 2.3, "bc"),
	);
	let [x, y] = reach(hand, turn + 38, 5);
	figure.draw(ball(x, y, 1.4, 1.2, "e"));
}

/** The walking tree of the buried forest. */
export const treant: CreatureDrawing = {
	width: 48,
	height: 48,
	feet: [24, 42],
	shadow: 1.5,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(48, 48), TREANT, moment),
	palettes: coatsOf(
		{
			a: "#c89868",
			b: "#885838",
			c: "#543424",
			d: "#98d050",
			e: "#489038",
			f: "#28582c",
			r: "#f05048",
			h: "#f0d8a0",
			x: "#ffd850",
		},
		{ rare: { r: "#ff78c8" }, "rare-strong": { r: "#ff78c8" } },
	),
};
