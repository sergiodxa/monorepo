/**
 * The Frozen Knight: plates of an old war under a shell of ice, with a crown of icicles frozen to his helmet, a
 * tall shield of clear ice and a long sword. Without the shell he is dark steel and a torn cape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, Figure, flat, limb, pixels, reach } from "../../creatures/figure";
import { drawSword } from "../../creatures/human";

/** A splinter of ice that grows from a place, leaning to a side. */
function drawSplinter(figure: Figure, [x, y]: Point, tall: number, lean: number): void {
	figure.draw(
		flat(
			[
				[x - 2, y],
				[x + lean, y - tall],
				[x + 2, y],
			],
			"i",
		),
		flat(
			[
				[x, y],
				[x + lean, y - tall],
				[x + 2, y],
			],
			"j",
		),
	);
}

/** The helmet: a flat top, a slit with a cold light behind it, and the crown of ice. */
function drawHelmet(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isBare, isHurt, isTired, view } = moment;
	let nose = view === "side" ? 1.5 : 0;
	if (!isBare)
		for (let [index, tall] of [6, 9, 6].entries())
			drawSplinter(figure, [x + (index - 1) * 4, y - 5], tall, (index - 1) * 1.6);
	figure.draw(
		flat(
			[
				[x - 6, y + 6],
				[x - 6, y - 5],
				[x - 4, y - 7],
				[x + 4, y - 7],
				[x + 6, y - 5],
				[x + 6 + nose, y + 1],
				[x + 5, y + 6],
			],
			"b",
		),
		flat(
			[
				[x - 6, y + 4],
				[x - 6, y - 5],
				[x - 4, y - 7],
				[x + 1, y - 7],
				[x - 3, y - 4],
				[x - 4, y + 4],
			],
			"a",
		),
		flat(
			[
				[x + 3, y + 6],
				[x + 4, y - 6],
				[x + 6, y - 5],
				[x + 6 + nose, y + 1],
				[x + 5, y + 6],
			],
			"c",
		),
	);
	if (view === "up") return;
	let lit = isHurt || isTired ? "k" : "x";
	let slit =
		view === "side"
			? ["kkkkkkk", `kkk${lit}${lit}kk`]
			: ["kkkkkkkkkk", `kk${lit}${lit}kk${lit}${lit}kk`];
	figure.mark(
		pixels(slit, Math.round(x - (view === "side" ? 0 : 5)), Math.round(y - 2)),
		pixels(["k", "k", "k", "k"], Math.round(x + (view === "side" ? 4 : -0.5)), Math.round(y + 1)),
	);
}

/** The shield: a slab of clear ice as tall as his chest, in front of him while he waits for a blow. */
function drawSlab(figure: Figure, [x, y]: Point, { pose, view }: Moment): void {
	let half = view === "side" ? 3 : 6;
	let rise = pose === "guard" ? 3 : 0;
	let [top, bottom] = [y - 10 - rise, y + 8 - rise];
	figure.draw(
		flat(
			[
				[x - half, bottom - 4],
				[x - half, top + 2],
				[x - half * 0.3, top],
				[x + half, top + 3],
				[x + half, bottom - 5],
				[x, bottom],
			],
			"j",
		),
		flat(
			[
				[x - half, bottom - 4],
				[x - half, top + 2],
				[x - half * 0.3, top],
				[x + half * 0.2, top + 1],
				[x - half * 0.4, bottom - 6],
			],
			"i",
		),
		flat(
			[
				[x + half * 0.4, bottom - 2],
				[x + half, top + 7],
				[x + half, bottom - 5],
			],
			"k",
		),
	);
	if (pose === "guard" && view !== "up")
		figure.mark(
			limb(
				[
					[x - half + 2, top + 6],
					[x + half - 3, top + 12],
				],
				0.6,
				0.6,
				"w",
			),
		);
}

const BUILD: Biped = {
	x: 32,
	feet: 45,
	leg: { length: 8, width: 2.6, apart: 3.8, tones: "abc", foot: "bc" },
	torso: { width: 7, height: 6.4, tones: "abc" },
	arm: { length: 9, width: 2.1, tones: "bc", hand: "ab" },
	shoulders: 7.6,
	neck: 8.8,
	style: "swing",
	back: (figure, [x, y], { frame, step, view }) => {
		let way = view === "side" ? -3 : 0;
		let sway = step + (frame % 2);
		figure.draw(
			flat(
				[
					[x + way - 5, y - 5],
					[x + way + 5, y - 5],
					[x + way * 1.6 + 7 + sway, y + 12],
					[x + way * 1.6 + 3, y + 9],
					[x + way * 1.6 + sway, y + 13],
					[x + way * 1.6 - 4, y + 9],
					[x + way * 1.6 - 7 + sway, y + 12],
				],
				"e",
			),
			flat(
				[
					[x + way + 1, y - 5],
					[x + way + 5, y - 5],
					[x + way * 1.6 + 7 + sway, y + 12],
					[x + way * 1.6 + 3, y + 9],
				],
				"f",
			),
		);
	},
	clothes: (figure, [x, y], { isBare, view }) => {
		if (view !== "up")
			figure.mark(
				limb(
					[
						[x, y - 4],
						[x, y + 3],
					],
					0.6,
					0.6,
					"c",
				),
				limb(
					[
						[x - 5, y + 3.6],
						[x + 5, y + 3.6],
					],
					0.9,
					0.9,
					"d",
				),
			);
		for (let side of view === "side" ? [0] : [-1, 1]) {
			let at = x + side * 8;
			figure.draw(ball(at, y - 4.4, 3.8, 3, "abc"));
			if (isBare) continue;
			drawSplinter(figure, [at + side, y - 5], 7, side * 4 - (side === 0 ? 3 : 0));
			drawSplinter(figure, [at - side * 2, y - 5], 5, side * 1.5);
			figure.mark(
				limb(
					[
						[at - 2, y - 5],
						[at + 2, y - 4],
					],
					1,
					1,
					"i",
				),
			);
		}
	},
	head: drawHelmet,
	held: (figure, hand, angle, { pose, view }) => {
		let across = view === "side" ? 40 : 24;
		let turned = pose === "guard" && view !== "up" ? across : angle;
		drawSword(figure, hand, turned, 15, "nm", "dk");
	},
	other: (figure, hand, _angle, moment) => {
		if (moment.isBare) return;
		let { pose, view } = moment;
		let isWaiting = pose === "guard";
		let at: Point = view === "side" ? reach(hand, 90, 7) : hand;
		if (isWaiting && view === "down") at = [hand[0] - 5, hand[1] - 1];
		if (isWaiting && view === "side") at = reach(hand, 90, 13);
		if (isWaiting && view === "up") at = [hand[0] + 3, hand[1]];
		drawSlab(figure, at, moment);
	},
};

/** The Frozen Knight. */
export const FROZEN_KNIGHT: StyleCreature = {
	head: 43,
	drawing: {
		width: 64,
		height: 52,
		feet: [32, 45],
		shadow: 1.2,
		rest: "flat",
		extras: ["guard"],
		draw: (moment) => drawBiped(new Figure(64, 52), BUILD, moment),
		palettes: coatsOf({
			a: "#a8b4cc",
			b: "#66708e",
			c: "#3c4460",
			d: "#d0a860",
			e: "#3c4c9c",
			f: "#28306c",
			i: "#ecfcff",
			j: "#9cdcf4",
			k: "#2a3a5c",
			n: "#f0f8ff",
			m: "#98a8c8",
			x: "#7ce8ff",
		}),
	},
};
