/**
 * The imp king: thin and long, with its wings closed around it as a cape, horns twice as long as its face and a crown of
 * fire that burns between them. It laughs as it calls.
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
import { ball, choose, curve, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { crownOf } from "./crown";

const FRAME = { width: 84, height: 80 } as const;
const FEET: Point = [42, 68];

/** Whether it calls its own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** Flames in a row, taller at the middle, which lean one way and the other. */
function drawFlames(figure: Figure, [x, y]: Point, size: number, frame: number): void {
	let lean = frame % 2 === 0 ? 1 : -1;
	let layers = [
		{ key: "R", scale: 1.25 },
		{ key: "r", scale: 1 },
		{ key: "Y", scale: 0.66 },
		{ key: "w", scale: 0.34 },
	];
	for (let { key, scale } of layers) {
		let shape = flat(
			crownOf(
				[x + lean * 0.4, y],
				size * scale,
				[6, 9, 13, 9, 6].map((tall) => tall * scale * (size / 6)),
				{
					dip: 4 * scale * (size / 6),
					lean: 1 + lean * 0.08,
				},
			),
			key,
		);
		if (key === "R") figure.draw(shape);
		else figure.mark(shape);
	}
}

/** Its wings, open as it gathers a blow and folded as a cape the rest of the time, and its tail. */
function drawWings(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, step, thrust, view } = moment;
	let isSide = view === "side";
	let open = choose(0, [isHurt, 0.6], [thrust !== 0, Math.abs(thrust)], [isCalling(moment), 1]);
	let way = isSide ? -1 : 1;
	let tail = curve([
		[x, y + 8],
		[x + way * 12, y + 17],
		[x + way * 20, y + 11 + step],
		[x + way * 21, y + 3 + step],
	]);
	let end = tail.at(-1)!;
	figure.draw(
		limb(tail, 1.6, 1, "bc"),
		flat(
			[
				[end[0] - 3.4, end[1] + 1],
				[end[0], end[1] - 7],
				[end[0] + 3.4, end[1] + 1],
			],
			"e",
		),
	);
	for (let side of isSide ? [-1] : [-1, 1]) {
		let at = (out: number, down: number): Point => [x + side * out, y + down];
		let tip = at(13 + open * 14, -8 - open * 12);
		let corners: Point[] = [
			at(3, -7),
			tip,
			at(15 + open * 14, 4 - open * 5),
			at(12 + open * 9, 3 - open * 2),
			at(14 + open * 6, 15 - open * 7),
			at(9 + open * 3, 12 - open * 4),
			at(7, 17 - open * 4),
			at(3, 6),
		];
		figure.draw(flat(corners, side < 0 ? "e" : "E"));
		for (let bone of [corners[2]!, corners[4]!, corners[6]!])
			figure.mark(limb([at(4, -6), bone], 0.6, 0.5, "f"));
		figure.draw(limb([at(3, -7), tip], 1.2, 0.9, "f"));
	}
}

/** Its head around the middle: a long chin, ears as knives, and a grin. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, thrust, view } = moment;
	let isSide = view === "side";
	for (let side of isSide ? [-1] : [-1, 1]) {
		let root: Point = [x + side * (isSide ? 1 : 6), y - 5];
		figure.draw(
			limb(
				curve([
					root,
					[root[0] + side * 8, y - 8],
					[root[0] + side * 10, y - 15],
					[root[0] + side * 6, y - 21],
				]),
				2.6,
				0.7,
				"dF",
			),
			flat(
				[
					[x + side * 6, y - 3],
					[x + side * 18, y - 5],
					[x + side * 6, y + 4],
				],
				side < 0 ? "a" : "b",
			),
		);
	}
	figure.draw(ball(x, y, 8.8, 7.6, "abc"));
	if (view !== "up") {
		let front = isSide ? 3 : 0;
		figure.draw(
			flat(
				[
					[x - 6 + front, y + 4],
					[x + 6 + front, y + 4],
					[x + front, y + 13],
				],
				"b",
			),
			ball(x + (isSide ? 8.4 : 0), y + 1.4, isSide ? 3 : 1.6, 1.8, "ab"),
		);
		drawEyes(
			figure,
			[x + (isSide ? 1.6 : 0), y - 3],
			moment,
			["oo..", "xxoo", ".xx."],
			isSide ? 1 : 2,
		);
		let isOpen = isCalling(moment) || thrust !== 0;
		let mouth = isOpen
			? ["owowowowo", "orrrrrrro", ".ooooooo."]
			: ["o.......o", ".owowowo.", "..ooooo.."];
		let laugh = isCalling(moment) ? frame : 0;
		figure.mark(
			pixels(
				isSide ? mouth.map((row) => row.slice(3)) : mouth,
				Math.round(x - (isSide ? -2 : 4.5)),
				Math.round(y + 4 + laugh),
			),
		);
	}
	drawFlames(figure, [x - (isSide ? 1 : 0), y - 5.6], 5.6, frame);
	figure.draw(
		limb(
			[
				[x - (isSide ? 7 : 6), y - 5.4],
				[x + (isSide ? 5 : 6), y - 5.4],
			],
			1.1,
			1.1,
			"yG",
		),
	);
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 13, width: 2, apart: 3.6, tones: "bc", foot: "EF" },
	torso: { width: 7, height: 8.6, tones: "abc" },
	arm: { length: 12, width: 1.8, tones: "abc", hand: "ab" },
	neck: 11,
	style: "cast",
	lifts: (moment) => (isCalling(moment) ? { elbow: [8, 1], hand: [12, -9] } : null),
	back: drawWings,
	clothes: (figure, [x, y], { view }) => {
		let isSide = view === "side";
		figure.draw(
			flat(
				[
					[x - 6.6, y + 4],
					[x + 6.6, y + 4],
					[x + 6, y + 11],
					[x, y + 16],
					[x - 6, y + 11],
				],
				"E",
			),
			limb(
				[
					[x - 6.6, y + 4],
					[x + 6.6, y + 4],
				],
				1.3,
				1.3,
				"yG",
			),
		);
		if (view === "up") return;
		let front = isSide ? 2 : 0;
		figure.draw(
			limb(
				[
					[x - 5 + front, y - 6],
					[x + front, y - 2],
					[x + 5 + front, y - 6],
				],
				1,
				1,
				"yG",
			),
			ball(x + front, y - 1.4, 1.9, 2.1, "rR"),
		);
	},
	head: drawHead,
	held: (figure, hand, _angle, { frame, isHurt, thrust }) => {
		if (isHurt) return;
		drawFlames(figure, [hand[0], hand[1] - 1.4], 3 + Math.abs(thrust) * 2.4, frame);
	},
};

/** The imp king. */
export const IMP_KING: StyleCreature = {
	head: 60,
	poses: { cackle: "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.2,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#ff9060",
			b: "#d84030",
			c: "#881c30",
			d: "#fff0c8",
			e: "#843470",
			E: "#5c2454",
			f: "#c070a8",
			F: "#a89878",
			r: "#f87828",
			R: "#b83020",
			Y: "#ffd048",
			y: "#ffd850",
			G: "#c08020",
			x: "#fff070",
		}),
	},
};
