/**
 * The Mimic: something that lives in the shape of a chest. Its lid is its upper jaw and its box the lower one, with a
 * long tongue and two eyes in the dark between them, and it stands on short legs that it hides while it waits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { Grid } from "../../sprite";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The room it is drawn in, and its place on the floor. */
const FRAME = { width: 48, height: 46 } as const;
const FEET: Point = [24, 42];

/** The lid of a chest shut, from the front. */
const LID: Grid = [
	".oooooooooooooooo.",
	"olmMaaaaaaaaaalmMo",
	"olmMaaaaaaaaaalmMo",
	"olmMbbbbbbbbbblmMo",
	"olmMDDDDDDDDDDlmMo",
	"olmMaaaaaaaaaalmMo",
	"olmMccccccccccmmMo",
	"olmMccccccccccmmMo",
	"oooooooooooooooooo",
];

/** The box of a chest, from the front. */
const BOX: Grid = [
	"olmMaaaaaaaaaalmMo",
	"olmMbbbbbbbbbblmMo",
	"olmMDDDDDDDDDDlmMo",
	"olmMbbbbbbbbbblmMo",
	"olmMDDDDDDDDDDlmMo",
	"olmMbbbbbbbbbblmMo",
	"olmMccccccccccmmMo",
	"oooooooooooooooooo",
];

/** The lock, whose upper half stays with the lid. */
const LOCK: Grid = ["oooo", "oyYo", "oYYo", "oooo"];

/** The plates of the hinges, seen from behind. */
const HINGE: Grid = ["oooo", "olMo", "omMo", "oooo"];

/** How its body is placed now: its foot, how open its mouth is, and whether its legs are out. */
interface Stance {
	x: number;
	foot: number;
	gape: number;
	isUp: boolean;
	tongue: number;
}

/** A chest at rest opens only a slit; the warning opens it halfway, and the bite shuts what it caught. */
function stanceOf({ frame, isHurt, isTired, pose, sink, step, thrust, view }: Moment): Stance {
	let isUp = pose !== "idle";
	let gather = Math.max(0, -thrust);
	let leap = Math.max(0, thrust);
	let side = view === "side" ? choose(thrust * 4, [isHurt, -2]) : step;
	let ahead = choose(leap * 2.4, [view === "up", -leap * 3], [view === "side", 0]);
	let gape = choose(
		3,
		[pose === "idle", frame === 0 ? 0 : 2],
		[isHurt, 5],
		[isTired, 6],
		[gather > 0, 3 + gather * 3],
		[leap > 0, 8 + leap * 2],
	);
	return {
		x: Math.round(FEET[0] + side),
		foot: Math.round(FEET[1] - (isUp ? 4 : 0) + (isUp ? sink * 0.7 : 0) - leap * 3 + ahead),
		gape,
		isUp,
		tongue: choose(0.3, [pose === "idle", 0], [isTired, 0.7], [leap > 0, 0.4 + leap * 0.6]),
	};
}

/** Short legs with two claws each, which stay on the floor while the body goes up. */
function drawLegs(figure: Figure, stance: Stance, moment: Moment): void {
	if (!stance.isUp) return;
	let isSide = moment.view === "side";
	let leap = Math.max(0, moment.thrust);
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, moment.step * side) * 2 + leap * 2;
		let x = stance.x + side * (isSide ? 4 + leap * 2 : 5.6 + leap);
		let foot: Point = [x + (isSide ? 1 : side * 0.6), FEET[1] - 1.6 - lifted];
		figure.draw(limb([[x, stance.foot - 1], foot], 2.2, 1.9, "bc"), ball(...foot, 2.9, 1.6, "bc"));
		figure.mark(pixels(["w.w"], Math.round(foot[0] - 1), Math.round(foot[1] + 0.6)));
	}
}

/** A row of teeth from one place to another, all of them to one side of the line. */
function teeth(from: Point, to: Point, count: number, long: number): Shape[] {
	let [dx, dy] = [(to[0] - from[0]) / count, (to[1] - from[1]) / count];
	let size = Math.hypot(dx, dy);
	return Array.from({ length: count }, (_, index) => {
		let [x, y] = [from[0] + dx * index, from[1] + dy * index];
		let tall = index % 2 === 0 ? long : long * 0.7;
		let tip: Point = [x + dx / 2 - (dy / size) * tall, y + dy / 2 + (dx / size) * tall];
		return flat([[x, y], [x + dx, y + dy], tip], "w");
	});
}

/** Its tongue, from the bottom of its mouth to where it hangs or is thrown. */
function drawTongue(figure: Figure, places: ReadonlyArray<Point>): void {
	let line = curve(places);
	figure.draw(limb(line, 2.4, 1.6, "de"));
	figure.mark(limb(line, 0.5, 0.5, "f"));
}

/** Its eyes in the dark of the mouth. */
function drawEyes(figure: Figure, [x, y]: Point, { isHurt, isTired, view }: Moment): void {
	let eye = choose(["xx", "xx"], [isHurt, ["ff"]], [isTired, ["xx"]]);
	let [left, top] = [Math.round(x), Math.round(y)];
	figure.mark(pixels(eye, left - 4, top));
	if (view === "down") figure.mark(pixels(eye, left + 2, top));
}

/** It from the front: the lid straight over the box, with the mouth between them. */
function drawDown(figure: Figure, moment: Moment, stance: Stance): void {
	let { foot, gape, tongue, x } = stance;
	let left = x - 9;
	let mouth = foot - 8;
	let top = mouth - 9 - Math.round(gape);
	figure.mark(pixels(BOX, left, mouth));
	figure.head([x, mouth], () => {
		if (gape > 0) {
			figure.mark(
				flat(
					[
						[left, top + 7],
						[left + 18, top + 7],
						[left + 18, mouth + 1],
						[left, mouth + 1],
					],
					"o",
				),
			);
			if (gape > 1) drawEyes(figure, [x, top + 9 + (gape > 5 ? 3 : 0)], moment);
		}
		figure.mark(pixels(LID, left, top));
		if (gape > 2)
			figure.mark(
				...teeth([left + 17, top + 9], [left + 1, top + 9], 5, -Math.min(4, 1.6 + gape * 0.4)),
			);
		if (tongue > 0) {
			let way = moment.frame % 2 === 0 ? 1 : 2;
			drawTongue(figure, [
				[x + 1, mouth],
				[x + 2 + way, mouth + 4 + tongue * 3],
				[x + way * 2 - 1, mouth + 5 + tongue * 9],
			]);
		}
		if (gape > 2)
			figure.mark(
				...teeth(
					[left + 2, mouth + 1],
					[left + 16, mouth + 1],
					4,
					-Math.min(3.6, 1.4 + gape * 0.3),
				),
			);
		else figure.mark(pixels(["ww", "w."], x - 5, mouth));
		figure.mark(pixels(LOCK, x - 2, top + 7));
	});
}

/** Turns a place around the hinge of the lid, by some degrees up. */
function lifted([hingeX, hingeY]: Point, angle: number, across: number, up: number): Point {
	let turn = (-angle * Math.PI) / 180;
	return [
		hingeX + across * Math.cos(turn) + up * Math.sin(turn),
		hingeY + across * Math.sin(turn) - up * Math.cos(turn),
	];
}

/** The lid from its side, open by an angle around the hinge at its back. */
function drawSideLid(figure: Figure, hinge: Point, angle: number): void {
	let at = (across: number, up: number): Point => lifted(hinge, angle, across, up);
	let arch = (inset: number): Point[] => [
		at(inset, inset),
		at(inset, 4.4),
		at(2.6, 7.6 - inset),
		at(10.4, 7.6 - inset),
		at(13 - inset, 4.4),
		at(13 - inset, inset),
	];
	figure.draw(flat(arch(0), "m"));
	figure.mark(flat(arch(1.2), "b"));
	figure.mark(limb([at(2, 5.4), at(10.6, 5.4)], 0.9, 0.9, "a"));
	figure.mark(limb([at(1.6, 2.6), at(11.4, 2.6)], 0.5, 0.5, "D"));
}

/** It from its side: the lid turns on its back edge like a jaw, over an end of the box. */
function drawSide(figure: Figure, moment: Moment, stance: Stance): void {
	let { foot, gape, tongue, x } = stance;
	let left = x - 7;
	let mouth = foot - 8;
	let hinge: Point = [left, mouth];
	let angle = gape * 5.4;
	let at = (across: number, up: number): Point => lifted(hinge, angle, across, up);
	figure.head(hinge, () => {
		if (gape > 0) {
			figure.draw(flat([hinge, at(12, 0.6), [left + 12, mouth + 1]], "o"));
			if (gape > 2) drawEyes(figure, [left + 10, mouth - 2 - gape * 0.3], moment);
		}
		drawSideLid(figure, hinge, angle);
		if (gape > 2) figure.mark(...teeth(at(13, 0), at(2, 0), 4, -Math.min(3.6, 1.6 + gape * 0.3)));
	});
	figure.draw(
		flat(
			[
				[left, mouth],
				[left + 13, mouth],
				[left + 13, foot],
				[left, foot],
			],
			"m",
		),
	);
	figure.mark(
		pixels(
			["aaaaaaaaaaa", "bbbbbbbbbbb", "DDDDDDDDDDD", "bbbbbbbbbbb", "DDDDDDDDDDD", "bbbbbbbbbbb"],
			left + 1,
			mouth + 1,
		),
	);
	figure.draw(pixels(["yy", "YY", "YY"], left + 13, mouth));
	figure.head(hinge, () => {
		if (gape > 2)
			figure.mark(
				...teeth([left + 3, mouth], [left + 13, mouth], 4, -Math.min(3, 1.2 + gape * 0.3)),
			);
		else figure.mark(pixels(["w"], left + 10, mouth));
		if (tongue === 0) return;
		let far = Math.max(0, moment.thrust) * 8;
		drawTongue(figure, [
			[left + 8, mouth - 0.4],
			[left + 14 + far * 0.6, mouth - 1 + (far > 0 ? -1 : 1)],
			[left + 16 + far, mouth + 7 * tongue - far * 0.7],
		]);
	});
}

/** It from behind: the lid comes up and shows its hinges, with the tips of what it bites with over its edge. */
function drawUp(figure: Figure, moment: Moment, stance: Stance): void {
	let { foot, gape, tongue, x } = stance;
	let left = x - 9;
	let mouth = foot - 8;
	let rise = Math.round(gape * 0.7);
	let top = mouth - 9 - rise;
	figure.head([x, mouth], () => {
		if (gape > 2) {
			let reach = Math.max(0, moment.thrust);
			drawTongue(figure, [
				[x + 2, top + 4],
				[x + 6 + reach, top - 1 - tongue * 2],
				[x + 3 + reach * 4, top - 3 - tongue * 6],
			]);
			figure.draw(...teeth([left + 2, top + 1], [left + 16, top + 1], 5, -3));
		}
		let wood = Array.from({ length: rise }, () => LID[3]!);
		figure.mark(pixels([...LID.slice(0, 4), ...wood, ...LID.slice(4)], left, top));
	});
	figure.mark(pixels(BOX, left, mouth));
	for (let side of [-1, 1]) figure.mark(pixels(HINGE, x - 2 + side * 3, mouth - 3));
}

/** Draws it in a moment. */
function drawMimic(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let stance = stanceOf(moment);
	let draw = { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	drawLegs(figure, stance, moment);
	draw(figure, moment, stance);
	return figure;
}

/** The Mimic. */
export const MIMIC: StyleCreature = {
	head: 18,
	hint: "wild/mimic-hidden",
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.4,
		rest: "back",
		draw: drawMimic,
		palettes: coatsOf({
			a: "#d89850",
			b: "#a86830",
			c: "#784420",
			d: "#f07890",
			e: "#c04468",
			f: "#701f38",
			D: "#4c2818",
			l: "#d4dae4",
			m: "#8890a4",
			M: "#545c70",
			y: "#ffe080",
			Y: "#d89830",
			x: "#ffe860",
		}),
	},
};
