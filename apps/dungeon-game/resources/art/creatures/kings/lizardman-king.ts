/**
 * The lizardman king: broad and old, with a frill of crimson behind its crown, a cloak of reeds and a tail that needs
 * room. It carries the shell of a tortoise as a shield and a halberd of bone.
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
import { ball, choose, curve, Figure, flat, limb, pixels, reach, rod } from "../figure";

import { crownOf } from "./crown";

const FRAME = { width: 104, height: 80 } as const;
const FEET: Point = [52, 68];

/** Whether it calls its own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** Its tail, as thick as a leg where it begins, with spines along it. */
function drawTail(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let lunge = Math.max(0, thrust);
	let sway = step * 2;
	let joints: Readonly<Record<Moment["view"], ReadonlyArray<Point>>> = {
		down: [
			[x + 4, y + 6],
			[x + 16, y + 13],
			[x + 26, y + 10 - lunge * 4],
			[x + 31 + sway, y - 2 - lunge * 5],
		],
		side: [
			[x - 5, y + 6],
			[x - 17, y + 13 - lunge * 6],
			[x - 28, y + 13 - lunge * 11],
			[x - 37, y + 3 - lunge * 8 + sway],
		],
		up: [
			[x, y + 6],
			[x - 3, y + 15],
			[x - 15, y + 18],
			[x - 28 + sway, y + 12 - lunge * 4],
		],
	};
	let line = curve(joints[view]);
	figure.draw(limb(line, 7, 0.9, "abc"));
	for (let [index, [across, down]] of line.entries())
		if (index % 2 === 1)
			figure.draw(
				flat(
					[
						[across - 2, down - 2],
						[across, down - 7 + index * 0.2],
						[across + 2, down - 2],
					],
					"d",
				),
			);
}

/** Its cloak of reeds over one shoulder and down its back. */
function drawCloak(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let isSide = view === "side";
	let sway = step * 1.4 - thrust * 2;
	let [left, right] = isSide ? [-15, 0] : [-16, 16];
	let hem = [15, 12, 16, 13, 16, 12, 15].map((down, index): Point => {
		return [x + right + ((left - right) * index) / 6 + sway, y + down];
	});
	figure.draw(flat([[x - (isSide ? 6 : 11), y - 8], [x + (isSide ? 3 : 11), y - 8], ...hem], "r"));
	for (let share of [0.15, 0.32, 0.5, 0.68, 0.85])
		figure.mark(
			limb(
				[
					[x + (left + (right - left) * share) * 0.7, y - 5],
					[x + left + (right - left) * share + sway, y + 12],
				],
				0.6,
				0.6,
				"R",
			),
		);
}

/** The frill behind its head, which stands up as it threatens or calls. */
function drawFrill(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let up = choose(0, [isTired || isHurt, -4], [isCalling(moment), 4], [thrust !== 0, 2.4]);
	let isSide = view === "side";
	let rays = isSide ? [-150, -115, -80, -45] : [-125, -98, -71, -44, -15, 15, 44, 71, 98, 125];
	let at: Point = [x - (isSide ? 3 : 0), y];
	let edge = rays.flatMap((angle, index): Point[] => {
		let next = rays[index + 1];
		let tip = reach(at, angle, 17 + up);
		return next === undefined || next - angle > 40
			? [tip]
			: [tip, reach(at, (angle + next) / 2, 12.6 + up * 0.6)];
	});
	figure.draw(flat([...edge, [x + (isSide ? 2 : 0), y + 7]], "d"));
	for (let angle of rays) figure.mark(limb([at, reach(at, angle, 15 + up)], 0.7, 0.5, "f"));
}

/** Its crown: gold beaten into the shape of reeds. */
function drawCrown(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(crownOf([x, y], 7, [6, 9, 12, 9, 6], { dip: 3, lean: 1.2 }), "y"),
		limb(
			[
				[x - 7, y],
				[x + 7, y],
			],
			1.6,
			1.6,
			"Y",
		),
	);
	figure.mark(ball(x, y - 4, 1.4, 2, "g"));
}

/** Its head from the side: a long muzzle with teeth, wide open as it bellows. */
function drawMuzzle(figure: Figure, [x, y]: Point, gape: number): void {
	figure.draw(
		limb(
			[
				[x + 1, y + 4],
				[x + 13, y + 5 + gape],
			],
			3.4,
			2,
			"p",
		),
		ball(x, y, 9, 8, "abc"),
		limb(
			[
				[x + 2, y + 1],
				[x + 15, y + 2 - gape * 0.4],
			],
			4.8,
			2.8,
			"abc",
		),
	);
	figure.mark(
		pixels(["w.w.w"], Math.round(x + 8), Math.round(y + 4.6 - gape * 0.2)),
		pixels(["o"], Math.round(x + 15), Math.round(y)),
	);
}

/** Its head from the front: flat and wide, with a pale jaw. */
function drawFace(figure: Figure, [x, y]: Point, gape: number): void {
	figure.draw(ball(x, y - 1, 10, 8, "abc"));
	if (gape > 1) figure.draw(ball(x, y + 7 + gape * 0.6, 6, 2 + gape * 0.6, "p"));
	figure.draw(ball(x, y + 4, 7.6, 5.4, "abc"));
	figure.mark(
		pixels(["o...o"], Math.round(x - 3), Math.round(y + 2)),
		limb(
			[
				[x - 6, y + 6],
				[x + 6, y + 6],
			],
			0.6,
			0.6,
			"o",
		),
		pixels(["w..w.w..w"], Math.round(x - 5), Math.round(y + 7)),
	);
}

/** Its head around the middle. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let gape = choose(0.6, [isCalling(moment), 5], [thrust > 0, 3], [isHurt || isTired, 2]);
	drawFrill(figure, [x, y], moment);
	if (view === "up") {
		figure.draw(ball(x, y, 9.4, 8, "abc"));
		for (let down of [0, 5])
			figure.draw(
				flat(
					[
						[x - 2, y + down + 3],
						[x, y + down - 3],
						[x + 2, y + down + 3],
					],
					"d",
				),
			);
		drawCrown(figure, [x, y - 5]);
		return;
	}
	let isShut = isHurt || isTired;
	let eye = isShut ? ["...", "ooo"] : ["ooo", "xxo", "xoo"];
	if (view === "side") {
		drawMuzzle(figure, [x, y], gape);
		figure.mark(pixels(eye, Math.round(x + 2), Math.round(y - 4)));
	} else {
		drawFace(figure, [x, y], gape);
		for (let side of [-1, 1]) figure.draw(ball(x + side * 6.6, y - 2, 3, 2.8, "ab"));
		figure.mark(
			pixels(eye, Math.round(x - 8), Math.round(y - 3)),
			pixels(
				eye.map((row) => Array.from(row).reverse().join("")),
				Math.round(x + 5),
				Math.round(y - 3),
			),
		);
	}
	drawCrown(figure, [x - (view === "side" ? 1 : 0), y - 6]);
}

/** Its shield: the shell of a tortoise with a rim of gold, as wide as its chest. */
function drawShell(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	let wide = view === "side" ? 8.4 : 11;
	figure.draw(ball(x, y, wide + 1.4, 13.4, "yyY"), ball(x, y, wide - 0.6, 11.4, "kkK"));
	let plate = (across: number, down: number): Point => [x + across * (wide / 11), y + down];
	figure.mark(
		...[0, 60, 120, 180, 240, 300].map((angle) => {
			let [near, far] = [5, 10.4].map((distance) => reach([0, 0], angle, distance));
			return limb([plate(...near!), plate(...far!)], 0.7, 0.7, "K");
		}),
		flat(
			[0, 60, 120, 180, 240, 300].map((angle) => plate(...reach([0, 0], angle, 5.4))),
			"K",
		),
		flat(
			[0, 60, 120, 180, 240, 300].map((angle) => plate(...reach([0, 0], angle, 4.2))),
			"l",
		),
	);
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 9, width: 4, apart: 6, tones: "abc", foot: "ab" },
	torso: { width: 11.4, height: 10.6, tones: "abc" },
	arm: { length: 13, width: 3.2, tones: "abc", hand: "ab" },
	neck: 11.4,
	style: "thrust",
	back: (figure, at, moment) => {
		if (moment.view === "up") drawCloak(figure, at, moment);
		drawTail(figure, at, moment);
		if (moment.view !== "up") drawCloak(figure, at, moment);
	},
	clothes: (figure, [x, y], { view }) => {
		let isSide = view === "side";
		let wide = isSide ? 8.6 : 10;
		if (view !== "up") {
			let front = isSide ? 4 : 0;
			figure.draw(ball(x + front, y + 1, isSide ? 5 : 7, 8.4, "pP"));
			for (let down of [-2, 1.4, 4.8])
				figure.mark(
					limb(
						[
							[x + front - 4, y + down],
							[x + front + 4, y + down],
						],
						0.5,
						0.5,
						"P",
					),
				);
		}
		figure.draw(
			limb(
				[
					[x - wide, y + 7],
					[x + wide, y + 7],
				],
				1.8,
				1.8,
				"yY",
			),
			flat(
				[
					[x - 5, y + 8],
					[x + 5, y + 8],
					[x + 3.6, y + 16],
					[x, y + 14],
					[x - 3.6, y + 16],
				],
				"r",
			),
		);
		for (let across of isSide ? [-3, 1, 5] : [-9, -5, 0, 5, 9])
			figure.draw(ball(x + across, y - 7.4 + Math.abs(across) * 0.16, 2, 2.6, "wsS"));
	},
	head: drawHead,
	held: (figure, hand, angle) => {
		figure.draw(rod(hand, angle, -14, 17, 1.3, "kK"));
		let at = (along: number, across: number): Point =>
			reach(reach(hand, angle, along), angle + 90, across);
		figure.draw(
			flat([at(15, -1.6), at(17, -3), at(27, 0), at(17, 3), at(15, 1.6)], "w"),
			flat([at(11, 1), at(9, 7), at(13, 9.4), at(17, 7), at(15, 1)], "w"),
		);
		figure.mark(
			limb([at(17, 0), at(24, 0)], 0.6, 0.5, "S"),
			limb([at(11, 6), at(15, 6.4)], 0.6, 0.6, "S"),
		);
		figure.draw(ball(...at(13, 0), 2, 2, "yY"));
	},
	other: (figure, [x, y], _angle, { isBare, view }) => {
		if (isBare || view === "up") return;
		drawShell(figure, [x + (view === "side" ? 9 : 2), y - (view === "side" ? 5 : 4)], view);
	},
};

/** The lizardman king. */
export const LIZARDMAN_KING: StyleCreature = {
	head: 60,
	poses: { "marsh-bellow": "drink", advance: "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.9,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#58c8a0",
			b: "#208078",
			c: "#144850",
			d: "#f05858",
			f: "#901c44",
			p: "#f0e8b0",
			P: "#c0a870",
			r: "#a88c4c",
			R: "#64502c",
			s: "#e8dcc0",
			S: "#a89880",
			k: "#b07440",
			K: "#64381c",
			l: "#dca058",
			y: "#ffd850",
			Y: "#b87c28",
			g: "#58e0f0",
			x: "#ffe850",
		}),
	},
};
