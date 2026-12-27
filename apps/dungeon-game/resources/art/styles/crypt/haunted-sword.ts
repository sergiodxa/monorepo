/**
 * The Haunted Sword: a long blade with a stone that looks from its guard and a torn ribbon where a hand should be. It
 * hangs in the air with its point down, turns it to whoever it goes for, and shivers stuck in the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, curve, Figure, flat, limb, pixels, reach, rod } from "../../creatures/figure";

/** The size of its drawing and where its shadow falls. */
const FRAME = { width: 64, height: 70 } as const;
const FEET: Point = [32, 60];

/** Where the point of the blade looks in each view, in degrees from the top. */
const WAYS = { down: 180, side: 90, up: 0 } as const;

/** Draws the sword by the middle of its guard, with its point toward an angle. */
function drawBlade(
	figure: Figure,
	guard: Point,
	angle: number,
	length: number,
	isDim: boolean,
): void {
	let end = reach(guard, angle, length);
	let side = (far: number, out: number): Point => reach(reach(guard, angle, far), angle + 90, out);
	figure.draw(
		flat([side(0, -3), side(length - 5, -2.6), end, side(length - 5, 2.6), side(0, 3)], "n"),
		flat([side(0, 0), side(length - 5, 0), end, side(length - 5, 2.6), side(0, 3)], "m"),
	);
	figure.mark(rod(guard, angle, 3, length - 8, 0.6, "l"));
	figure.draw(rod(guard, angle, -8, 0, 1.4, "gG"));
	figure.draw(ball(...reach(guard, angle, -9.5), 2.4, 2.4, "de"));
	let [left, right] = [side(-1, -8), side(-1, 8)];
	figure.draw(limb([reach(left, angle, 2), guard, reach(right, angle, 2)], 1.5, 1.5, "de"));
	figure.draw(ball(guard[0], guard[1], 3, 3, isDim ? "fk" : "xq"));
	if (!isDim) figure.mark(pixels(["w"], Math.floor(guard[0] - 1), Math.floor(guard[1] - 1)));
}

/** The ribbon that hangs from its grip and trails behind it. */
function drawRibbon(figure: Figure, from: Point, angle: number, wave: number): void {
	let back = angle + 180;
	let bend = reach(reach(from, back, 5), back + 90, wave);
	let end = reach(reach(from, back, 11), back + 90, -wave * 1.4);
	figure.draw(limb(curve([from, bend, end]), 1.5, 0.7, "rR"));
}

/** Draws the sword in a moment. */
function drawSword(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let wave = (frame % 2 === 0 ? 2.4 : -2.4) + step;
	if (pose === "fall" && frame === 1) {
		drawBlade(figure, [20, 57], 90, 29, true);
		drawRibbon(figure, [11, 57], 90, 2);
		return figure;
	}
	let way: number = WAYS[view];
	let isAiming = pose === "signal" || pose === "attack" || pose === "stagger";
	if (!isAiming) {
		let lean = (frame % 2 === 0 ? 8 : -8) + (isTired ? 26 : 0) + (view === "side" ? 14 : 0);
		let guard: Point = [32, 27 + sink * 2];
		drawRibbon(figure, reach(guard, 180 - lean, -9), 180 - lean, wave);
		drawBlade(figure, guard, 180 - lean, 30, isHurt);
		return figure;
	}
	let isStuck = pose === "stagger";
	let far = isStuck ? 4 : thrust * 5;
	let middle: Point = view === "side" ? [23, 40] : [32, view === "down" ? 30 : 46];
	let guard = reach(middle, way, far);
	if (pose === "attack") {
		for (let side of [-5, 5])
			figure.mark(rod(reach(guard, way + 90, side), way, -14, -2, 0.7, "q"));
	}
	drawRibbon(figure, reach(guard, way, -9), way, isStuck ? 3 : wave * 0.6);
	drawBlade(figure, guard, way, isStuck ? 19 : 30, isStuck);
	if (isStuck) {
		let hole = reach(guard, way, 19);
		for (let turn of [-60, -20, 25, 62]) figure.mark(rod(hole, way + turn, 1, 5, 0.7, "k"));
	}
	return figure;
}

/** The Haunted Sword. */
export const HAUNTED_SWORD: StyleCreature = {
	head: 46,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.5,
		rest: null,
		draw: drawSword,
		palettes: coatsOf(
			{
				n: "#f0f8ff",
				m: "#90a4c8",
				l: "#5868a0",
				d: "#f0c860",
				e: "#a87838",
				f: "#6c5068",
				g: "#7c4c5c",
				G: "#4c2c44",
				r: "#e05868",
				R: "#8c2c50",
				q: "#48c8f0",
				k: "#2c2c48",
				x: "#a8f8ff",
			},
			{
				strong: { n: "#c8d0f0", m: "#6874a8", q: "#ff4b4b" },
				rare: { r: "#84dcc8", R: "#3c98a4", q: "#ff6be0" },
				"rare-strong": { r: "#bc88e4", R: "#7448ac", q: "#e8b040" },
			},
		),
	},
};
