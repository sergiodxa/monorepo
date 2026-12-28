/**
 * The goblin king: twice as wide as any of its own, with a crown too small for its head, a red cape with
 * fur and a horn at its side, which goes to its mouth as it calls them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Point } from "../figure";

import { flip } from "../../sprite";
import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { ball, choose, curve, Figure, flat, limb, pixels, rod } from "../figure";

const FRAME = { width: 84, height: 70 } as const;
const FEET: Point = [42, 58];

/** Whether it blows its horn in a moment, or is about to. */
function isBlowing({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** One of its ears, with a ring of gold. */
function drawEar(figure: Figure, [x, y]: Point, side: number, droop: number): void {
	figure.draw(
		flat(
			[
				[x + side * 8, y - 5],
				[x + side * 23, y - 7 + droop],
				[x + side * 10, y + 5],
			],
			"b",
		),
	);
	figure.mark(
		limb(
			[
				[x + side * 11, y - 1.5],
				[x + side * 18, y - 5 + droop * 0.8],
			],
			1,
			0.7,
			"f",
		),
	);
	figure.draw(ball(x + side * 16, y - 1 + droop * 0.7, 1.6, 1.6, "yY"));
}

/** The crown, tilted and too small for the head under it. */
function drawCrown(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x - 7, y],
				[x - 9, y - 8],
				[x - 4.5, y - 4.5],
				[x, y - 10.5],
				[x + 4.5, y - 4.5],
				[x + 9, y - 8],
				[x + 7, y],
			],
			"y",
		),
		flat(
			[
				[x - 7, y - 2],
				[x + 7, y - 2],
				[x + 7, y],
				[x - 7, y],
			],
			"Y",
		),
	);
	figure.mark(ball(x, y - 3.6, 1.5, 1.7, "r"), pixels(["w"], x - 6, y - 4));
	for (let side of [-1, 0, 1]) {
		figure.mark(ball(x + side * 9, y - (side === 0 ? 10.5 : 8), 1.3, 1.3, "r"));
	}
}

/** The horn of a beast bound in gold, from its mouth to its bell, with the fingers that hold it. */
function drawHorn(figure: Figure, [x, y]: Point, way: number): void {
	let end: Point = [x + way * 18, y - 5];
	let bend: Point[] = [[x, y], [x + way * 7, y + 3], [x + way * 14, y + 1.5], end];
	figure.draw(limb(curve(bend), 1.1, 3.6, "wsS"), ball(end[0], end[1], 4, 2.6, "yY"));
	figure.mark(ball(end[0], end[1] - 0.4, 2.6, 1.4, "o"));
	figure.draw(ball(x + way * 9, y + 3, 2.6, 3.4, "ab"));
	figure.mark(
		limb(
			[
				[x + way * 7.4, y + 2.6],
				[x + way * 10.6, y + 2.6],
			],
			0.5,
			0.5,
			"c",
		),
	);
}

/** Its head around the middle: a long nose, two tusks and a beard it is proud of. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, thrust, view } = moment;
	let droop = choose(0, [isHurt, 6], [thrust < 0, -3], [isBlowing(moment), -4]);
	let blink = ["oo.oo", ".ooo.", "oo.oo"];
	if (view === "side") {
		figure.draw(ball(x, y, 11, 9.6, "abc"));
		drawEar(figure, [x - 1, y], -1, droop);
		figure.draw(ball(x + 11.5, y + 2, 4.6, 2.6, "abc"));
		figure.mark(
			pixels(isHurt ? blink : ["oooo", "xxxo", "xoo."], Math.round(x + 2), Math.round(y - 4)),
			pixels(["ooooooo", "ww....."], Math.round(x + 3), Math.round(y + 5)),
		);
		drawCrown(figure, [x - 1, y - 7.5]);
		if (isBlowing(moment)) drawHorn(figure, [x + 10, y + 6], 1);
		return;
	}
	if (view === "up" && isBlowing(moment)) drawHorn(figure, [x - 3, y + 5], -1);
	drawEar(figure, [x, y], -1, droop);
	drawEar(figure, [x, y], 1, droop);
	figure.draw(ball(x, y, 12, 9.8, "abc"));
	if (view === "up") {
		drawCrown(figure, [x, y - 6.5]);
		return;
	}
	let eye = isHurt ? blink : ["ooo..", "xxooo", "xoxo.", ".xx.."];
	let top = Math.round(y - 4);
	figure.mark(
		pixels(eye, Math.round(x - 8), top),
		pixels(flip(eye), Math.round(x + 3), top),
		pixels(["oooooooooooo", ".ww......ww.", ".w........w."], Math.round(x - 6), Math.round(y + 4)),
	);
	figure.draw(ball(x, y + 2, 2.4, 3.2, "abc"));
	drawCrown(figure, [x, y - 7]);
	if (isBlowing(moment)) drawHorn(figure, [x + 1, y + 6.5], 1);
}

/** The cape behind it, with a collar of fur. */
function drawCape(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let sway = step * 1.5 - thrust * 2;
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x - 2, y - 9],
					[x + 3, y - 9],
					[x - 4, y + 15],
					[x - 17 + sway, y + 15],
				],
				"r",
			),
		);
		return;
	}
	figure.draw(
		flat(
			[
				[x - 9, y - 9],
				[x + 9, y - 9],
				[x + 16 + sway, y + 15],
				[x - 16 + sway, y + 15],
			],
			"r",
		),
	);
	figure.mark(
		flat(
			[
				[x - 16 + sway, y + 12.5],
				[x + 16 + sway, y + 12.5],
				[x + 16 + sway, y + 15],
				[x - 16 + sway, y + 15],
			],
			"R",
		),
	);
}

/** The belly over its belt, the collar of fur, and the horn while it hangs from it. */
function drawClothes(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let side = view === "side" ? 3 : 0;
	if (view !== "up") {
		figure.mark(ball(x + side, y + 1, 7.5, 7, "ab"), pixels(["c"], x + side, y + 3));
	}
	figure.draw(
		limb(
			[
				[x - 10, y + 7],
				[x, y + 8.6],
				[x + 10, y + 7],
			],
			1.7,
			1.7,
			"kK",
		),
	);
	if (view !== "up") figure.draw(ball(x + side, y + 8.4, 2.6, 2.3, "yY"));
	let tufts = view === "side" ? [-6, -2, 2, 6] : [-10, -6, -2, 2, 6, 10];
	figure.draw(...tufts.map((at) => ball(x + at, y - 8 + Math.abs(at) * 0.12, 3, 2.6, "wsS")));
	if (!isBlowing(moment) && view !== "up") {
		figure.draw(
			limb(
				curve([
					[x + side - 9, y + 9],
					[x + side - 11, y + 13],
					[x + side - 7, y + 16],
				]),
				2.6,
				0.8,
				"wsS",
			),
		);
	}
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 6, width: 3.4, apart: 5.4, tones: "def", foot: "kK" },
	torso: { width: 12.4, height: 10.4, tones: "def" },
	arm: { length: 12, width: 3, tones: "abc", hand: "ab" },
	neck: 9,
	style: "swing",
	lifts: (moment) => {
		if (!isBlowing(moment)) return null;
		return moment.view === "side"
			? { elbow: [11, 7], hand: [20, 0.5] }
			: { elbow: [7.5, 7], hand: [-1, 1.5] };
	},
	head: drawHead,
	back: drawCape,
	clothes: drawClothes,
	held: (figure, hand, angle) => {
		figure.draw(
			rod(hand, angle, -4, 9, 1.4, "kK"),
			rod(hand, angle, 10, 17, 4, "kkK"),
			rod(hand, angle, 10, 10.6, 4.4, "yY"),
		);
		for (let [turn, along] of [
			[-16, 13],
			[14, 15],
			[-6, 18],
		] as const) {
			figure.mark(rod(hand, angle + turn, along, along + 0.6, 1, "w"));
		}
	},
};

/** The goblin king. */
export const GOBLIN_KING: StyleCreature = {
	head: 47,
	poses: { horn: "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.9,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#b0dc58",
			b: "#68a038",
			c: "#386428",
			d: "#a878c0",
			e: "#6c4488",
			f: "#42285c",
			k: "#c08850",
			K: "#704424",
			r: "#d83848",
			R: "#ffd35a",
			s: "#e0d0b0",
			S: "#a08868",
			x: "#ffe860",
			y: "#ffd850",
			Y: "#c08020",
		}),
	},
};
