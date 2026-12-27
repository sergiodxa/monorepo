/**
 * The Mantis: thin and upright on four legs like stalks, with a face like a wedge and two scythes for arms, folded
 * before it while it waits and open wide as it cuts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb } from "../../creatures/figure";

/** One of its arms: from the shoulder to the elbow, and from there the blade, with its teeth inward. */
function drawArm(figure: Figure, shoulder: Point, elbow: Point, tip: Point): void {
	figure.draw(limb([shoulder, elbow], 1.8, 1.6, "abc"));
	let [dx, dy] = [tip[0] - elbow[0], tip[1] - elbow[1]];
	let long = Math.hypot(dx, dy) || 1;
	let [nx, ny] = [-dy / long, dx / long];
	let bend = nx * (shoulder[0] - elbow[0]) + ny * (shoulder[1] - elbow[1]) > 0 ? -1 : 1;
	let at = (along: number, out: number): Point => [
		elbow[0] + dx * along + nx * bend * out,
		elbow[1] + dy * along + ny * bend * out,
	];
	figure.draw(
		flat([at(-0.06, -1.4), at(0.3, 2.6), at(0.7, 2.4), at(1, 0), at(0.55, -1), at(0.2, -1.6)], "e"),
		flat([at(0.02, 0.6), at(0.32, 2.6), at(0.7, 2.4), at(1, 0), at(0.6, 1.2)], "d"),
	);
	figure.draw(ball(elbow[0], elbow[1], 1.8, 1.8, "bc"));
}

/** Its face, wider at the eyes than anywhere else, with two feelers. */
function drawHead(figure: Figure, [x, y]: Point, { isHurt, view }: Moment, turn: number): void {
	let isSide = view === "side";
	for (let side of isSide ? [0.4, 1] : [-1, 1])
		figure.draw(
			limb(
				[
					[x + side * 1.4, y - 2],
					[x + side * 4 + turn * 2, y - 8],
					[x + side * (isSide ? 8 : 7) + turn * 2, y - 9.4 + (isHurt ? 4 : 0)],
				],
				0.6,
				0.4,
				"c",
			),
		);
	let face: Point[] = isSide
		? [
				[x - 4, y - 3.4],
				[x + 2.6, y - 3.4],
				[x + 6.4, y + 3.4],
				[x + 3.6, y + 4],
				[x - 2, y + 1],
			]
		: [
				[x - 6.6, y - 3.6],
				[x + 6.6, y - 3.6],
				[x + 1.6, y + 4.6],
				[x - 1.6, y + 4.6],
			];
	figure.draw(flat(face, view === "up" ? "b" : "a"));
	for (let side of isSide ? [0.2] : [-1, 1]) {
		let eye: Point = [x + side * 5.4, y - 2.6];
		figure.draw(ball(eye[0], eye[1], 2.8, 2.5, view === "up" ? "bc" : "x"));
		if (view === "up") continue;
		figure.mark(ball(eye[0] + turn * 0.6, eye[1] + 0.3, isHurt ? 2 : 0.9, isHurt ? 0.6 : 1, "o"));
	}
}

/** Its four legs, thin and bent high. */
function drawLegs(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let isSide = view === "side";
	for (let [index, across] of [-8, -4, 4, 8].entries()) {
		let lift = (index % 2 === 0 ? step : -step) > 0 ? 2 : 0;
		let at = isSide ? across - 3 : across;
		figure.draw(
			limb(
				[
					[x + (isSide ? at * 0.4 : Math.sign(across) * 2), y],
					[x + at * 1.1, y - 3.4],
					[x + at * 1.4 + (isSide ? step * (index % 2 === 0 ? 1.4 : -1.4) : 0), 43 - lift],
				],
				1.1,
				0.8,
				"bc",
			),
		);
	}
}

/** Where its elbows and the ends of its blades go in a moment, from a shoulder, on one side of it. */
function armOf(moment: Moment, side: number): { elbow: Point; tip: Point } {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	if (isTired)
		return { elbow: [side * 5 + (isSide ? 4 : 0), 5], tip: [side * 6 + (isSide ? 6 : 0), 15] };
	if (isHurt)
		return { elbow: [side * 6 - (isSide ? 2 : 0), -2], tip: [side * 10 - (isSide ? 6 : 0), 6] };
	if (thrust < 0) {
		let up = -thrust;
		if (isSide)
			return { elbow: [2 + side * 2, -5 * up], tip: [-7 * up + 4 + side * 2, -16 * up - 2] };
		return { elbow: [side * (6 + up * 3), -4 * up], tip: [side * (6 + up * 8), -16 * up] };
	}
	if (thrust > 0) {
		if (isSide) return { elbow: [8, side * 2 - 1], tip: [18 + thrust * 2, side * 6 + 2] };
		let down = view === "up" ? -1 : 1;
		return { elbow: [side * 5, 3 * down], tip: [-side * 9 * thrust, 11 * down * thrust] };
	}
	if (isSide) return { elbow: [6 + side, 3], tip: [8 + side * 2, -7] };
	return { elbow: [side * 6, 4], tip: [side * 3.4, -5] };
}

/** Draws it in a moment. */
function drawMantis(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(60, 50);
	let isSide = view === "side";
	let lean = isSide
		? choose(0, [isHurt, -3], [thrust > 0, thrust * 3], [thrust < 0, thrust * 2])
		: 0;
	let hip: Point = [28, 32 + sink];
	let chest: Point = [hip[0] + (isSide ? 4 : 0) + lean, 20 + sink + (isTired ? 3 : 0)];
	let drawTail = () => {
		if (isSide)
			figure.draw(
				limb([hip, [hip[0] - 9, hip[1] - 1.4], [hip[0] - 18, hip[1] + 3]], 4.4, 1.6, "abc"),
				limb(
					[
						[hip[0] - 1, hip[1] - 3.4],
						[hip[0] - 16, hip[1] - 0.6],
					],
					2,
					1,
					"de",
				),
			);
		else figure.draw(ball(hip[0], hip[1] + 1, 5.4, view === "up" ? 6.4 : 4.6, "abc"));
		if (view === "up")
			for (let side of [-1, 1])
				figure.draw(
					flat(
						[
							[hip[0] + side * 0.6, hip[1] - 9],
							[hip[0] + side * 6.4, hip[1] - 4],
							[hip[0] + side * 9.4, hip[1] + 6],
							[hip[0] + side * 4, hip[1] + 3],
						],
						side < 0 ? "d" : "e",
					),
				);
	};
	if (view !== "up") drawTail();
	drawLegs(figure, hip, moment);
	let shoulder = (side: number): Point => [chest[0] + (isSide ? side : side * 3), chest[1]];
	let drawArms = (sides: ReadonlyArray<number>) => {
		for (let side of sides) {
			let { elbow, tip } = armOf(moment, side);
			let [x, y] = shoulder(side);
			drawArm(figure, [x, y], [x + elbow[0], y + elbow[1]], [x + tip[0], y + tip[1]]);
		}
	};
	if (isSide) drawArms([-1]);
	if (view === "up") drawArms([-1, 1]);
	figure.draw(limb([hip, chest], 3.2, 2.8, "abc"));
	if (view === "down")
		for (let down of [4, 7, 10, 13])
			figure.mark(
				flat(
					[
						[hip[0] - 2.6, chest[1] + down],
						[hip[0] + 2.6, chest[1] + down],
						[hip[0] + 2, chest[1] + down + 1],
						[hip[0] - 2, chest[1] + down + 1],
					],
					"c",
				),
			);
	if (view === "up") drawTail();
	figure.head(chest, () => {
		drawHead(
			figure,
			[chest[0] + (isSide ? 2 : 0), chest[1] - 6 + (isTired ? 2 : 0)],
			moment,
			isSide ? 1 : 0,
		);
	});
	if (view === "down") drawArms([-1, 1]);
	if (isSide) drawArms([1]);
	return figure;
}

/** The Mantis. */
export const MANTIS: StyleCreature = {
	head: 34,
	poses: { "mantis-stance": "guard" },
	drawing: {
		width: 60,
		height: 50,
		feet: [28, 43],
		shadow: 1,
		rest: "side",
		draw: drawMantis,
		palettes: coatsOf({
			a: "#f0ffb0",
			b: "#a4d058",
			c: "#4c7c3c",
			d: "#fffcf0",
			e: "#c0c4a8",
			f: "#6c7860",
			x: "#ff70b0",
		}),
	},
};
