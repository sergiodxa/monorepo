/**
 * The Snapping Plant: a trap of two lobes on a stem as thick as an arm, over the rosette it grew from. It smells of
 * honey, bends back like a bow, and shuts on whoever came to look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb } from "../../creatures/figure";

/** The size of its drawing and the place of its root. */
const FRAME = { width: 72, height: 56 } as const;
const FEET: Point = [32, 48];

/** A broad leaf of the rosette from its root to its tip, half of it in the shade, with a vein. */
function drawLeaf(figure: Figure, [x, y]: Point, out: number, down: number): void {
	let long = Math.hypot(out, down);
	let [across, along] = [(-down / long) * 3.4, (out / long) * 3.4];
	let middle: Point = [x + out * 0.6, y + down * 0.6 - 2];
	let tip: Point = [x + out, y + down];
	figure.draw(
		flat(
			[
				[x, y],
				[middle[0] + across, middle[1] + along],
				tip,
				[middle[0] - across, middle[1] - along],
			],
			"b",
		),
		flat([[x, y], [middle[0] + across, middle[1] + along], tip, middle], "c"),
	);
	figure.mark(limb([[x, y], middle, [x + out * 0.85, y + down * 0.85]], 0.5, 0.4, "a"));
}

/** The leaves behind its stem, or those before it. */
function drawRosette(figure: Figure, isBefore: boolean, { frame, isHurt, isTired }: Moment): void {
	let droop = choose(frame % 2, [isHurt, -2], [isTired, 2]) * 0.6;
	let leaves: ReadonlyArray<Point> = isBefore
		? [
				[-14, 0 + droop],
				[14, 0 + droop],
				[-6, 2.4],
				[7, 2.4],
			]
		: [
				[-12, -7 + droop],
				[12, -7 + droop],
			];
	for (let [out, down] of leaves) drawLeaf(figure, [FEET[0], FEET[1] - 3], out, down);
}

/** Teeth along the edge of a lobe, each from its foot in the direction it grows. */
function teeth(feet: ReadonlyArray<Point>, [out, down]: Point): Shape {
	return (x, y) => {
		for (let foot of feet) {
			let share = ((x - foot[0]) * out + (y - foot[1]) * down) / (out * out + down * down);
			if (share < 0 || share > 1) continue;
			let away = Math.hypot(x - foot[0] - out * share, y - foot[1] - down * share);
			if (away < 1.1 - share * 0.6) return "w";
		}
		return null;
	};
}

/** How far its lobes are apart, from shut to wide open. */
function gapeOf({ frame, isHurt, isTired, pose, thrust }: Moment): number {
	return choose(
		0.45 + (pose === "idle" && frame === 1 ? 0.12 : 0),
		[isTired, 0.3],
		[isHurt, 0.7],
		[thrust < 0, 0.6 - thrust * 0.4],
		[thrust === 1, 0.12],
		[thrust > 0, 0.95],
	);
}

/** The trap from its side: an upper and a lower lobe that open to the right like a shell. */
function drawJaws(figure: Figure, [x, y]: Point, tilt: number, gape: number): void {
	let turn = (angle: number, far: number, off = 0): Point => {
		let [cos, sin] = [Math.cos(angle), Math.sin(angle)];
		return [x + cos * far - sin * off, y + sin * far + cos * off];
	};
	let lobe = (side: number): void => {
		let angle = tilt + side * gape * 0.75;
		let rim = [4, 8, 12, 15].map((far) => turn(angle, far, side * 0.6));
		let inwards: Point = [
			Math.sin(angle) * side * 4.6 + Math.cos(angle) * 1.4,
			-Math.cos(angle) * side * 4.6 + Math.sin(angle) * 1.4,
		];
		figure.draw(teeth(rim, inwards));
		figure.draw(
			limb(
				[turn(angle, 1, side * 3), turn(angle, 7, side * 5), turn(angle, 15, side * 1.8)],
				4.4,
				2,
				"abc",
			),
			limb(
				[turn(angle, 1, side * 0.6), turn(angle, 14, side * 0.4)],
				1.4,
				0.9,
				side < 0 ? "ef" : "de",
			),
		);
		figure.mark(
			...[3, 7, 11].map((far, index) => {
				let [spotX, spotY] = turn(angle, far, side * (6 - index * 0.8));
				return ball(spotX, spotY, 1.3, 1.1, "e");
			}),
		);
	};
	figure.draw(ball(x, y, 4.4, 4.4, "abc"));
	let heart = turn(tilt, 4);
	if (gape > 0.2) figure.mark(ball(heart[0], heart[1], 3 + gape, gape * 5, "f"));
	lobe(1);
	lobe(-1);
	if (gape > 0.4) {
		let drop = turn(tilt, 6);
		figure.mark(ball(drop[0], drop[1], 1.4, 1.4, "x"));
	}
}

/** The trap from the front: a mouth as wide as its head, framed by teeth. */
function drawMouth(figure: Figure, [x, y]: Point, moment: Moment): void {
	let gape = gapeOf(moment);
	let open = 1 + gape * 5.4;
	let wide = 10;
	figure.draw(
		ball(x, y - open * 0.55, wide, 5.4 + gape * 1.6, "abc"),
		ball(x, y + open * 0.6, wide - 0.6, 5 + gape, "abc"),
	);
	figure.mark(
		ball(x - 5.4, y - open * 0.8 - 3, 1.7, 1.2, "e"),
		ball(x + 0.6, y - open * 0.8 - 4.4, 1.9, 1.2, "e"),
		ball(x + 6, y - open * 0.8 - 2.4, 1.5, 1.1, "e"),
	);
	figure.draw(ball(x, y, wide - 1.6, open + 0.4, "d"));
	figure.mark(ball(x, y + 0.2, wide - 3, Math.max(0.6, open - 1), "f"));
	if (gape > 0.4)
		figure.mark(
			ball(x - 2.4, y + open * 0.35, 1.3, 1.2, "x"),
			ball(x + 2.6, y + open * 0.35, 1.3, 1.2, "x"),
		);
	let rim = (side: number, shift: number): Point[] =>
		[-6, -3, 0, 3, 6].map((across) => [
			x + across + shift,
			y + side * open * Math.sqrt(1 - ((across + shift) / wide) ** 2),
		]);
	let long = Math.max(1.8, Math.min(3.4, open));
	figure.mark(teeth(rim(-1, 0), [0, long]), teeth(rim(1, 1.2), [0, -long]));
}

/** The trap from behind: a wide leaf with ribs that ends in two points, and the teeth that stand past its edge. */
function drawBack(figure: Figure, [x, y]: Point, moment: Moment): void {
	let gape = gapeOf(moment) * 2;
	let top = y - 1;
	let rim: ReadonlyArray<Point> = [
		[-13, -4 - gape],
		[-7.6, -7.4 - gape],
		[0, -9 - gape],
		[7.6, -7.4 - gape],
		[13, -4 - gape],
	];
	figure.draw(
		...rim.map(([out, up]) => {
			let foot: Point = [x + out * 0.8, top + up + 2];
			return limb([foot, [foot[0] + out * 0.4, foot[1] - 7 + Math.abs(out) * 0.2]], 1.3, 0.5, "w");
		}),
	);
	let upper = [[-16, 0], ...rim, [16, 0]].map(([out, up]): Point => [x + out! * 0.92, top + up!]);
	figure.draw(
		flat([...upper, [x + 8, top + 5], [x, top + 7], [x - 8, top + 5]], "b"),
		flat([upper[0]!, upper[1]!, upper[2]!, upper[3]!, [x - 1, top - 5], [x - 9, top - 2]], "a"),
		flat([upper[6]!, [x + 8, top + 5], [x, top + 7], [x - 8, top + 5], [x, top + 3]], "c"),
	);
	figure.mark(
		...[-9, -4.4, 4.4, 9].map((out) =>
			limb(
				[
					[x, top + 5],
					[x + out, top - 5 - gape + Math.abs(out) * 0.3],
				],
				0.5,
				0.5,
				"c",
			),
		),
		ball(x - 8, top - 2.4, 1.7, 1.2, "e"),
		ball(x - 0.6, top - 5 - gape, 1.9, 1.3, "e"),
		ball(x + 7, top - 3, 1.7, 1.3, "e"),
		ball(x + 3, top + 1.4, 1.4, 1, "e"),
	);
}

/** Two small leaves halfway up the stem. */
function drawBracts(figure: Figure, [x, y]: Point): void {
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side, y + 2],
					[x + side * 5, y - 3],
					[x + side * 9, y - 3.6],
					[x + side * 6, y + 1],
				],
				side < 0 ? "a" : "b",
			),
		);
}

/** The places its stem goes through, from the root to the trap, by the side it is seen from. */
function stemOf({ frame, isHurt, isTired, pose, step, thrust, view }: Moment): Point[] {
	let [x, y] = [FEET[0], FEET[1] - 3];
	let sway = step * 1.4 + (pose === "idle" && frame === 1 ? 0.8 : 0);
	if (view === "side")
		return choose<Point[]>(
			[
				[x, y],
				[x - 7, y - 9],
				[x - 5 + sway, y - 19],
				[x + 3 + sway, y - 21],
			],
			[
				isHurt,
				[
					[x, y],
					[x - 8, y - 8],
					[x - 11, y - 17],
					[x - 6, y - 21],
				],
			],
			[
				isTired,
				[
					[x, y],
					[x - 4, y - 11],
					[x + 4, y - 15 + frame],
					[x + 9, y - 8 + frame],
				],
			],
			[
				thrust < 0,
				[
					[x, y],
					[x - 3, y - 9],
					[x - 12, y - 16],
					[x - 14 + thrust * 2, y - 23],
				],
			],
			[
				thrust === 1,
				[
					[x, y],
					[x + 1, y - 10],
					[x + 10, y - 13],
					[x + 20, y - 10],
				],
			],
			[
				thrust > 0,
				[
					[x, y],
					[x - 4, y - 11],
					[x + 4, y - 18],
					[x + 12, y - 17],
				],
			],
		);
	let away = view === "up" ? -1 : 1;
	return choose<Point[]>(
		[
			[x, y],
			[x - 5, y - 8],
			[x - 3 + sway, y - 15],
			[x + sway, y - 21],
		],
		[
			isHurt,
			[
				[x, y],
				[x + 5, y - 8],
				[x + 5, y - 15],
				[x + 4, y - 20],
			],
		],
		[
			isTired,
			[
				[x, y],
				[x - 6, y - 8],
				[x - 4, y - 12],
				[x + 1, y - 10 + frame],
			],
		],
		[
			thrust < 0,
			[
				[x, y],
				[x - 5, y - 9],
				[x - 4, y - 17],
				[x, y - 22 + thrust * 3 * away],
			],
		],
		[
			thrust === 1,
			[
				[x, y],
				[x - 3, y - 7],
				[x - 1, y - 10],
				[x, y - (view === "up" ? 25 : 6)],
			],
		],
		[
			thrust > 0,
			[
				[x, y],
				[x - 4, y - 8],
				[x - 2, y - 13],
				[x, y - (view === "up" ? 23 : 13)],
			],
		],
	);
}

/** Draws it in a moment: only its stem and its trap move, for its root holds it where it is. */
function drawPlant(moment: Moment): Figure {
	let { isHurt, isTired, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let joints = curve(stemOf(moment));
	let tip = joints.at(-1)!;
	drawRosette(figure, false, moment);
	let trap = (): void => {
		let tilt = choose(0.1, [isHurt, -0.9], [isTired, 1.1], [thrust < 0, -0.75], [thrust > 0, 0.2]);
		if (view === "side") drawJaws(figure, tip, tilt, gapeOf(moment));
		else if (view === "up") drawBack(figure, tip, moment);
		else drawMouth(figure, tip, moment);
	};
	figure.draw(limb(joints, 3.2, 2.2, "abc"));
	drawBracts(figure, joints[Math.floor(joints.length * 0.45)]!);
	drawRosette(figure, true, moment);
	figure.head(joints.at(-3)!, trap);
	return figure;
}

/** The Snapping Plant. */
export const SNAP_PLANT: StyleCreature = {
	head: 34,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.2,
		rest: "side",
		draw: drawPlant,
		palettes: coatsOf({
			a: "#b0e070",
			b: "#5ca850",
			c: "#2f6850",
			d: "#ffb0a0",
			e: "#c84c88",
			f: "#702858",
			w: "#fff8dc",
			x: "#ffe068",
		}),
	},
};
