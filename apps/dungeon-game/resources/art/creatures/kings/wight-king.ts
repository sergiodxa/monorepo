/**
 * The wight king: a suit of black iron with nobody alive inside, two blue lights for eyes, and a crown of ice that has
 * grown into its helmet. Its sword is as tall as the character, and frost falls from it.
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
import { ball, curve, Figure, flat, limb, pixels, reach, rod } from "../figure";
const FRAME = { width: 98, height: 84 } as const;
const FEET: Point = [48, 70];

/** Whether it calls its own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** A shard of ice from a place outwards, lit on one of its sides. */
function drawShard(figure: Figure, root: Point, angle: number, long: number, wide: number): void {
	let tip = reach(root, angle, long);
	let [left, right] = [reach(root, angle - 90, wide), reach(root, angle + 90, wide)];
	figure.draw(flat([left, tip, right], "j"));
	figure.mark(flat([root, tip, right], "J"), limb([left, tip], 0.5, 0.4, "i"));
}

/** Its crown: five shards of ice over a band of old gold. */
function drawCrown(figure: Figure, [x, y]: Point): void {
	for (let [across, angle, long] of [
		[-7, -26, 10],
		[7, 26, 10],
		[-3.6, -11, 13],
		[3.6, 11, 13],
		[0, 0, 17],
	] as const)
		drawShard(figure, [x + across, y], angle, long, 2.3);
	figure.draw(
		limb(
			[
				[x - 8.4, y],
				[x + 8.4, y],
			],
			1.5,
			1.5,
			"gG",
		),
	);
	figure.mark(ball(x, y, 1.4, 1.4, "x"));
}

/** Its helmet around the middle, open over the dark where its eyes are. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	figure.draw(ball(x, y, isSide ? 9 : 9.6, 9.4, "abc"));
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x, y - 6],
					[x, y + 7],
				],
				0.9,
				0.9,
				"c",
			),
		);
		drawCrown(figure, [x, y - 5]);
		return;
	}
	let front = isSide ? 4 : 0;
	figure.draw(
		flat(
			[
				[x - 7 + front, y - 3],
				[x + 6.6 + front * 0.6, y - 3],
				[x + 5 + front * 0.7, y + 9],
				[x + front, y + 12],
				[x - 5 + front, y + 9],
			],
			"o",
		),
	);
	let eyes = isSide ? [front - 0.6] : [-3.6, 3.6];
	for (let across of eyes) {
		if (isHurt) continue;
		let tall = isTired ? 0.9 : 2;
		figure.mark(
			ball(x + across, y, 2.8, tall + 0.9, "J"),
			ball(x + across, y, 1.9, tall, "x"),
			ball(x + across, y, 0.9, 0.9, "w"),
		);
	}
	if (thrust !== 0 || isCalling(moment))
		figure.mark(ball(x + front + 1, y + 9, 3.4, 1.7, "J"), ball(x + front + 2, y + 9, 2, 1, "i"));
	figure.draw(
		limb(
			[
				[x + front * 1.6, y - 3],
				[x + front * 1.6, y + 6],
			],
			1.3,
			0.8,
			"ab",
		),
	);
	drawCrown(figure, [x - (isSide ? 1 : 0), y - 5.6]);
}

/** Its cape, in rags, with frost along the hem. */
function drawCape(figure: Figure, [x, y]: Point, { frame, step, thrust, view }: Moment): void {
	let isSide = view === "side";
	let sway = step * 1.5 - thrust * 2 + (frame % 2);
	let [left, right] = isSide ? [-21, -2] : [-19, 19];
	let hem = [17, 22, 16, 23, 17, 23, 16, 22, 17].map((down, index): Point => {
		return [x + right + ((left - right) * index) / 8 + sway, y + down];
	});
	figure.draw(
		flat([[x - (isSide ? 8 : 11), y - 10], [x + (isSide ? 1 : 11), y - 10], ...hem], "e"),
	);
	for (let index of [1, 3, 5, 7]) {
		let [across, down] = hem[index]!;
		figure.mark(
			limb(
				[
					[(across + x) / 2, y],
					[across, down - 6],
				],
				0.7,
				0.7,
				"f",
			),
			flat(
				[
					[across - 1.8, down - 4],
					[across + 1.8, down - 4],
					[across, down],
				],
				"j",
			),
		);
	}
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 10, width: 3.4, apart: 5.4, tones: "abc", foot: "bc" },
	torso: { width: 11.4, height: 11, tones: "abc" },
	arm: { length: 13, width: 3.2, tones: "abc", hand: "bc" },
	shoulders: 12.6,
	neck: 10.4,
	style: "swing",
	lifts: (moment) => (isCalling(moment) ? { elbow: [9, 0], hand: [11, -12] } : null),
	back: drawCape,
	clothes: (figure, [x, y], { view }) => {
		let isSide = view === "side";
		let front = isSide ? 3 : 0;
		figure.draw(
			flat(
				[
					[x - (isSide ? 8 : 10), y + 6],
					[x + (isSide ? 8 : 10), y + 6],
					[x + (isSide ? 8 : 11), y + 15],
					[x + 4, y + 18],
					[x, y + 14],
					[x - 4, y + 18],
					[x - (isSide ? 8 : 11), y + 15],
				],
				"e",
			),
			limb(
				[
					[x - (isSide ? 9 : 10.6), y + 6],
					[x + (isSide ? 9 : 10.6), y + 6],
				],
				1.6,
				1.6,
				"gG",
			),
		);
		if (view !== "up") {
			figure.mark(
				limb(
					curve([
						[x - 7 + front, y - 4],
						[x + front, y],
						[x + 7 + front * 0.4, y - 4],
					]),
					0.7,
					0.7,
					"a",
				),
				limb(
					curve([
						[x - 6 + front, y],
						[x + front, y + 4],
						[x + 6 + front * 0.4, y],
					]),
					0.7,
					0.7,
					"a",
				),
			);
			figure.draw(ball(x + front, y - 4, 2.6, 2.8, "ijJ"));
		}
		for (let side of isSide ? [-0.1] : [-1, 1]) {
			let at: Point = [x + side * 13, y - 8];
			drawShard(figure, [at[0] - side * 2, at[1] - 2], side * 24, 11, 2.4);
			drawShard(figure, [at[0] + side * 3, at[1] - 1], side * 52, 9, 2.2);
			figure.draw(ball(at[0], at[1], 5.6, 4.8, "abc"));
			figure.mark(
				limb(
					[
						[at[0] - 4, at[1] + 2.6],
						[at[0] + 4, at[1] + 2.6],
					],
					0.6,
					0.6,
					"g",
				),
			);
		}
	},
	head: (figure, at, moment) => {
		drawHead(figure, at, moment);
		if (!isCalling(moment)) return;
		let [x, y] = at;
		let across = { down: 24, side: 11, up: -24 }[moment.view];
		let size = 4.4 + moment.frame;
		figure.draw(ball(x + across, y - 9, size, size, "ijJ"));
	},
	held: (figure, hand, angle) => {
		let at = (along: number, across: number): Point =>
			reach(reach(hand, angle, along), angle + 90, across);
		figure.draw(rod(hand, angle, -5, 4, 1.2, "kK"));
		figure.draw(flat([at(4, -3), at(23, -2.6), at(29, 0), at(23, 2.6), at(4, 3)], "j"));
		figure.mark(
			flat([at(4, 0), at(29, 0), at(23, 2.6), at(4, 3)], "J"),
			limb([at(5, 0), at(26, 0)], 0.6, 0.6, "i"),
			pixels(["w"], at(20, -2)[0], at(20, -2)[1]),
		);
		figure.draw(limb([at(4, -6.4), at(4, 6.4)], 1.5, 1.5, "gG"));
	},
};

/** The wight king. */
export const WIGHT_KING: StyleCreature = {
	head: 64,
	poses: { raise: "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#8890b8",
			b: "#4c5480",
			c: "#2c3054",
			e: "#385098",
			f: "#243060",
			g: "#ffe080",
			G: "#b87830",
			i: "#e8fcff",
			j: "#88d8f8",
			J: "#4088c8",
			k: "#887088",
			K: "#504058",
			x: "#50e8ff",
		}),
	},
};
