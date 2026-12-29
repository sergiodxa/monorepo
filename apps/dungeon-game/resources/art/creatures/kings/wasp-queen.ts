/**
 * The wasp queen: twice as long as any of her wasps, with a collar of fur, four wings that never stop, and a
 * striped body that curves under her to its sting. Her scepter is a comb of honey, and points where the swarm goes.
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
import { ball, curve, Figure, flat, limb, pixels, rod, reach } from "../figure";

import { crownOf } from "./crown";

const FRAME = { width: 88, height: 76 } as const;
const FEET: Point = [44, 66];

/** Whether it calls its own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** Her four wings, up at one beat and down at the next. */
function drawWings(figure: Figure, [x, y]: Point, { frame, isHurt, thrust, view }: Moment): void {
	let beat = frame % 2 === 0 && !isHurt ? 0 : 7;
	let spread = 1 + Math.max(0, -thrust) * 0.12;
	for (let side of view === "side" ? [-1] : [-1, 1]) {
		let out = (far: number): number => x + side * far * spread;
		let root: Point = [x + side * (view === "side" ? 3 : 4), y - 5];
		let low: Point = [out(24), y + 4 + beat * 0.6];
		let high: Point = [out(30), y - 19 + beat];
		figure.draw(limb([root, low], 1.6, 5, "zZ"), limb([root, high], 1.8, 6.6, "wzZ"));
		figure.mark(limb([root, [out(26), y - 17 + beat]], 0.5, 0.5, "Z"));
		figure.mark(limb([root, [out(21), y + 3 + beat * 0.6]], 0.5, 0.5, "w"));
	}
}

/** Her striped body from her waist to the sting, which curls forward as she gathers a blow. */
function drawAbdomen(figure: Figure, [x, y]: Point, { frame, pose, thrust, view }: Moment): void {
	let isSide = view === "side";
	let hum = pose === "drink" && frame % 2 === 1 ? 1 : 0;
	let curl = isSide ? -6 + Math.abs(thrust) * 7 : 0;
	let long = isSide ? 1 : 1 - Math.max(0, thrust) * 0.12;
	let spine = curve([
		[x + hum, y + 5],
		[x + (isSide ? -6 : 0) - hum, y + 12 * long],
		[x + (isSide ? -5 : 0) + curl * 0.4 + hum, y + 20 * long],
		[x + curl, y + 25 * long],
	]);
	let end = spine.at(-1)!;
	figure.draw(limb([end, [end[0] + (isSide ? 2 + curl * 0.3 : 0), end[1] + 6]], 1.5, 0.5, "wS"));
	let wide = [3.6, 5, 6.6, 7.8, 8.2, 8, 7.4, 6.6, 5.6, 4.6, 3.6, 2.8, 2.2];
	figure.draw(...spine.map((at, index) => ball(at[0], at[1], wide[index] ?? 2, 2.8, "abc")));
	for (let index of [0, 1, 4, 7, 10]) {
		let [across, down] = spine[index]!;
		figure.mark(ball(across, down, (wide[index] ?? 2) - 0.2, 1.7, "eeE"));
	}
}

/** Her head around the middle: two large eyes, feelers, and a tall crown of wax. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, view } = moment;
	let isSide = view === "side";
	let droop = isHurt || isTired ? 5 : 0;
	for (let side of isSide ? [1] : [-1, 1]) {
		let at = isSide ? x + 4 : x + side * 4;
		figure.draw(
			limb(
				curve([
					[at, y - 5],
					[at + side * 5, y - 12 + droop],
					[at + side * 11, y - 12 + droop],
				]),
				0.8,
				0.8,
				"e",
			),
			ball(at + side * 11, y - 12 + droop, 1.4, 1.4, "e"),
		);
	}
	figure.draw(ball(x, y, isSide ? 8.6 : 9.6, 8, "abc"));
	if (view !== "up") {
		let eyes: Point[] = isSide
			? [[x + 3.6, y - 0.4]]
			: [
					[x - 5.4, y - 0.4],
					[x + 5.4, y - 0.4],
				];
		for (let [across, down] of eyes) {
			figure.draw(ball(across, down, 3.6, isHurt || isTired ? 1.4 : 4.6, "xX"));
			if (!isHurt && !isTired)
				figure.mark(pixels(["ww", "w."], Math.round(across - 2), Math.round(down - 3)));
		}
		let jaw = Math.round(x + (isSide ? 5 : 0));
		figure.mark(pixels(isSide ? ["ee", ".e"] : ["e..e", ".ee."], jaw - 2, Math.round(y + 5)));
	}
	let band: Point = [x - (isSide ? 1 : 0), y - 5.6];
	figure.draw(
		flat(crownOf(band, 5.6, [7, 9, 13, 9, 7]), "y"),
		limb(
			[
				[band[0] - 5.4, band[1]],
				[band[0] + 5.4, band[1]],
			],
			1,
			1,
			"Y",
		),
	);
	figure.mark(ball(band[0], band[1] - 5, 1.2, 1.8, "r"));
}

const QUEEN: Biped = {
	x: FEET[0],
	feet: 41,
	leg: { length: 0, width: 0, apart: 0, tones: "e", foot: "e" },
	torso: { width: 7.4, height: 7, tones: "def" },
	arm: { length: 10, width: 1.6, tones: "eE", hand: "eE" },
	neck: 9.4,
	style: "cast",
	lifts: (moment) => (isCalling(moment) ? { elbow: [7, -1], hand: [9, -10] } : null),
	back: drawWings,
	clothes: (figure, at, moment) => {
		drawAbdomen(figure, at, moment);
		let [x, y] = at;
		let isSide = moment.view === "side";
		figure.draw(ball(x, y - 1, isSide ? 6 : 7, 5.4, "def"));
		let tufts = isSide ? [-5, -1.6, 1.8, 5] : [-8, -4.8, -1.6, 1.6, 4.8, 8];
		figure.draw(...tufts.map((across) => ball(x + across, y - 5, 2.7, 2.9, "wsS")));
	},
	head: drawHead,
	held: (figure, hand, angle, { thrust }) => {
		figure.draw(rod(hand, angle, -7, 9, 0.9, "yY"));
		let top = reach(hand, angle, 13);
		if (thrust !== 0) figure.mark(ball(top[0], top[1], 6.6, 6.6, "z"));
		figure.draw(ball(top[0], top[1], 4.6, 4.6, "yyY"));
		figure.mark(
			pixels(["r.r", "...", "r.r"], Math.round(top[0]) - 2, Math.round(top[1]) - 2),
			pixels(["r"], Math.round(top[0]) - 1, Math.round(top[1]) - 1),
		);
	},
};

/** The wasp queen. */
export const WASP_QUEEN: StyleCreature = {
	head: 64,
	poses: { hum: "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.1,
		lift: 10,
		rest: "back",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), QUEEN, moment),
		palettes: coatsOf({
			a: "#fff088",
			b: "#f0b828",
			c: "#a86818",
			d: "#a07048",
			e: "#4c3840",
			E: "#30222c",
			f: "#543028",
			s: "#f4e0b8",
			S: "#b89868",
			z: "#d0ecf8",
			Z: "#88b4d0",
			x: "#d83048",
			X: "#801838",
			y: "#ffd850",
			Y: "#c08020",
			r: "#d86018",
		}),
	},
};
