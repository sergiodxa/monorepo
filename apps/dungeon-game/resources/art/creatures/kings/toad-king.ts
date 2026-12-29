/**
 * The toad king: as wide as a door, with a mouth from side to side, a mantle of lily leaves and a white lily for a
 * crown. Its throat swells like a drum as it calls its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { ball, curve, Figure, flat, limb } from "../figure";

import { crownOf } from "./crown";

const FRAME = { width: 92, height: 68 } as const;
const FEET: Point = [46, 58];

/** Whether it calls its own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** One of its eyes, which stick out of the top of its head. */
function drawEye(figure: Figure, [x, y]: Point, { isHurt, isTired, view }: Moment): void {
	figure.draw(ball(x, y, 4.8, 4.8, "abc"));
	if (view === "up") return;
	if (isHurt || isTired) {
		figure.mark(
			limb(
				[
					[x - 3, y + 1],
					[x + 3, y + 1],
				],
				0.7,
				0.7,
				"o",
			),
		);
		return;
	}
	figure.mark(ball(x, y + 0.4, 3.4, 3.4, "x"), ball(x, y + 0.7, 2.6, 1.1, "o"));
}

/** Its crown: a lily in flower between two points of gold. */
function drawLily(figure: Figure, [x, y]: Point): void {
	figure.draw(flat(crownOf([x, y], 6, [6, 3, 6]), "y"));
	for (let [across, tall] of [
		[-5, 6],
		[5, 6],
		[-2.6, 9],
		[2.6, 9],
		[0, 10.5],
	] as const) {
		figure.draw(
			flat(
				[
					[x + across * 0.3 - 1.8, y - 1],
					[x + across - 1.4, y - tall * 0.6],
					[x + across * 1.2, y - tall],
					[x + across + 1.4, y - tall * 0.6],
					[x + across * 0.3 + 1.8, y - 1],
				],
				across > 0 ? "P" : "p",
			),
		);
	}
	figure.mark(ball(x, y - 2.4, 1.8, 1.4, "y"));
}

/** Its head around the middle, wider than its shoulders, with the throat under it. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, thrust, view } = moment;
	let isSide = view === "side";
	let front = isSide ? 4 : 0;
	let swell = isCalling(moment) ? 5 + frame * 2.4 : Math.max(0, -thrust) * 3;
	if (view === "up") {
		if (swell > 3) figure.draw(ball(x, y + 5, 14 + swell, 5 + swell * 0.6, "de"));
		figure.draw(ball(x, y, 16, 8.6, "abc"));
		for (let side of [-1, 1]) drawEye(figure, [x + side * 9.4, y - 6.4], moment);
		drawLily(figure, [x, y - 6]);
		return;
	}
	figure.draw(ball(x + front, y + 7 + swell * 0.4, 9 + swell, 4 + swell * 0.8, "def"));
	figure.draw(ball(x, y, isSide ? 14 : 16.4, 8.6, "abc"));
	figure.draw(ball(x + front, y + 4.4, isSide ? 11 : 14.6, 4.6, "def"));
	let gape = Math.max(0, thrust);
	if (gape > 0) {
		figure.draw(ball(x + front + (isSide ? 3 : 0), y + 4, isSide ? 7 : 9, 2 + gape * 2, "R"));
	} else {
		let from = isSide ? x - 5 : x - 14;
		let to = isSide ? x + 14.4 : x + 14;
		figure.mark(
			limb(
				curve([
					[from, y + 1.6],
					[(from + to) / 2, y + 4.4],
					[to, y + 1.6],
				]),
				0.8,
				0.8,
				"o",
			),
		);
	}
	for (let across of isSide ? [9.4, 12] : [-1.8, 1.8])
		figure.mark(ball(x + across, y - 1.4, 0.7, 0.7, "c"));
	for (let side of isSide ? [0.3] : [-1, 1])
		drawEye(figure, [x + side * 9.4 + (isSide ? 2 : 0), y - 6.8], moment);
	drawLily(figure, [x - (isSide ? 5 : 0), y - 6.4]);
}

/** Its mantle: lily leaves sewn together, longer behind. */
function drawMantle(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let sway = step * 1.4 - thrust * 2;
	let leaves: ReadonlyArray<readonly [number, number, number]> =
		view === "side"
			? [
					[-14, 11, 7],
					[-15, 3, 7.4],
					[-11, -5, 7],
				]
			: [
					[-15, 12, 7],
					[15, 12, 7],
					[-5, 14, 7.4],
					[5, 14, 7.4],
					[-14, 3, 7.4],
					[14, 3, 7.4],
					[0, 5, 8],
					[-9, -5, 7.4],
					[9, -5, 7.4],
				];
	for (let [across, down, size] of leaves) {
		let at: Point = [x + across + sway * (down / 12), y + down];
		figure.draw(ball(at[0], at[1], size, size * 0.72, "gGh"));
		figure.mark(
			limb([at, [at[0] + (across < 0 ? -1 : 1) * size * 0.7, at[1] + 1.4]], 0.5, 0.5, "h"),
		);
	}
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 5, width: 4.2, apart: 10, tones: "abc", foot: "bc" },
	torso: { width: 17, height: 12, tones: "abc" },
	arm: { length: 13, width: 3.2, tones: "abc", hand: "bc" },
	neck: 7,
	style: "claw",
	stamps: true,
	back: drawMantle,
	clothes: (figure, [x, y], { view }) => {
		if (view === "up") return;
		let front = view === "side" ? 4 : 0;
		figure.mark(ball(x + front, y + 2, view === "side" ? 9 : 12, 9, "def"));
		for (let [across, down] of [
			[-13, 0],
			[13, 1],
			[-14.4, 4],
			[14, 5],
		] as const)
			if (view === "down") figure.draw(ball(x + across, y + down, 1.8, 1.8, "gG"));
		figure.draw(ball(x + front, y - 5, 2.6, 2.6, "yY"));
		figure.mark(ball(x + front, y - 5, 1.2, 1.2, "r"));
	},
	head: drawHead,
};

/** The toad king. */
export const TOAD_KING: StyleCreature = {
	head: 50,
	poses: { croak: "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2.2,
		rest: "back",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#c0d070",
			b: "#7c9444",
			c: "#465a2e",
			d: "#fff4c0",
			e: "#e0c488",
			f: "#a08058",
			g: "#70c070",
			G: "#3c8c58",
			h: "#205c48",
			p: "#fff0fa",
			P: "#f0a8d0",
			x: "#ffa030",
			y: "#ffd850",
			Y: "#c08020",
			r: "#e04858",
			R: "#a02848",
		}),
	},
};
