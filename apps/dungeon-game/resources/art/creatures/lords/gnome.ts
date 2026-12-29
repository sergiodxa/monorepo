/**
 * Gnome, the lord of earth: an old man no taller than a boot, with a hat of moss and a beard down to the ground. He
 * never comes down from his rock, and two hands of stone as large as a door do everything for him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Moment } from "../creature";
import type { Figure as FigureOf, Point } from "../figure";

import { coatsOf } from "../creature";
import { ball, choose, Figure, flat, limb, shaped } from "../figure";
import { drawEyes } from "../human";

import { isDown, isRaising, lock } from "./parts";

const FRAME = { width: 132, height: 112 } as const;
const FEET: Point = [66, 100];

/** A hand of stone: open with its palm ahead, or shut in a fist. */
function drawHand(
	figure: FigureOf,
	[x, y]: Point,
	{ isLit, isOpen, side }: { side: number; isOpen: boolean; isLit: boolean },
): void {
	let glow = isLit ? "y" : "g";
	if (isOpen) {
		figure.draw(
			...[-8, -2.6, 2.8, 8].map((across, index) =>
				limb(
					[
						[x + across, y - 6],
						[x + across * 1.15, y - 18 - [1, 4, 4, 0][index]!],
					],
					3.3,
					2.8,
					"abc",
				),
			),
		);
		figure.draw(
			limb(
				[
					[x - side * 8, y + 3],
					[x - side * 15, y - 1],
					[x - side * 17, y - 8],
				],
				3.8,
				2.8,
				"abc",
			),
		);
		figure.draw(ball(x, y, 12.4, 11, "abc"));
		figure.mark(ball(x, y, 4.6, 4.4, "c"), ball(x, y, 3, 2.8, glow));
	} else {
		figure.draw(ball(x, y, 13, 11, "abc"));
		figure.draw(...[-9, -3, 3, 9].map((across) => ball(x + across, y + 5, 3.8, 5, "abc")));
		figure.draw(
			limb(
				[
					[x - side * 9, y - 3],
					[x - side * 3, y + 1],
				],
				4,
				3.2,
				"ab",
			),
		);
		figure.mark(
			limb(
				[
					[x - 7, y - 6],
					[x - 1, y - 3.4],
					[x + 6, y - 6],
				],
				1,
				1,
				glow,
			),
		);
	}
	figure.draw(ball(x + side * 5, y + (isOpen ? 11 : -9), 5, 2.6, "mM"));
}

/** The rock he stands on, which floats a hand over the floor with crystals under it. */
function drawRock(figure: FigureOf, [x, y]: Point): void {
	figure.draw(
		...(
			[
				[-13, 9, 11],
				[0, 12, 15],
				[12, 8, 10],
			] as const
		).map(([across, wide, tall]) =>
			flat(
				[
					[x + across - wide * 0.6, y + 5],
					[x + across + wide * 0.5, y + 5],
					[x + across, y + 5 + tall],
				],
				"gG".at(across === 0 ? 0 : 1)!,
			),
		),
	);
	figure.draw(
		shaped(
			[
				[x - 14, y + 1],
				[x, y + 4],
				[x + 14, y + 1],
			],
			[7, 9, 7],
			"abc",
		),
	);
	figure.draw(ball(x - 8, y - 5, 10, 3.6, "mM"), ball(x + 9, y - 4.6, 9, 3.4, "mM"));
}

/** The old man himself, whose hat is half of him. */
function drawMan(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { frame, isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let isUp = thrust < 0 || isRaising(moment);
	let slump = isTired ? 3 : 0;
	let head: Point = [x + (isSide ? 1 + thrust * 2 : 0), y - 17 + slump];
	figure.draw(ball(x - 4, y - 1.4, 4, 2.4, "q"), ball(x + 4, y - 1.4, 4, 2.4, "q"));
	figure.draw(ball(x, y - 7, 8.6, 7, "ceE".slice(1)));
	for (let side of isSide ? [1] : [-1, 1]) {
		let hand: Point = choose<Point>(
			[x + side * 9, y - 5],
			[isUp, [x + side * 11, y - 20]],
			[thrust > 0, [x + side * (isSide ? 13 : 7), y - (view === "up" ? 13 : 5)]],
		);
		figure.draw(
			limb([[x + side * 5, y - 10], [x + side * 9, y - 9], hand], 2.6, 2.2, "eE"),
			ball(...hand, 2.5, 2.4, "sS"),
		);
	}
	figure.head([head[0], head[1] + 6], () => {
		let [hx, hy] = head;
		if (view !== "up") {
			let face = hx + (isSide ? 2 : 0);
			figure.draw(ball(hx, hy, 8, 7, "sS"));
			figure.draw(
				flat(
					[
						[face - 8, hy + 1],
						[face + 8, hy + 1],
						[face + 7, hy + 9],
						[face + 3 + (frame % 2), hy + 17],
						[face, hy + 13],
						[face - 3, hy + 18],
						[face - 7, hy + 9],
					],
					"w",
				),
			);
			figure.mark(
				limb(
					[
						[face - 4, hy + 6],
						[face - 3, hy + 12],
					],
					0.6,
					0.6,
					"l",
				),
				limb(
					[
						[face + 4, hy + 6],
						[face + 2, hy + 12],
					],
					0.6,
					0.6,
					"l",
				),
			);
			if (thrust > 0 || isRaising(moment) || isHurt || isTired)
				figure.mark(ball(face, hy + 5, 2, 1.7, "o"));
			figure.draw(ball(face + (isSide ? 3 : 0), hy + 1.6, 3, 2.4, "S"));
			drawEyes(figure, [face + (isSide ? 0.4 : 0), hy - 3], moment, ["ww", "xo", "xo"], 2);
		} else figure.draw(ball(hx, hy, 8, 7, "wl"));
		let tip: Point = [hx - (isSide ? 9 : 5) + (frame % 2) * 1.4, hy - 25 + (isTired ? 7 : 0)];
		figure.draw(
			lock([[hx, hy - 5], [hx - 1, hy - 14], [hx + 2, hy - 20], tip], 9.4, "mmM"),
			limb(
				[
					[hx - 10, hy - 4],
					[hx + 10, hy - 4],
				],
				2.8,
				2.8,
				"mM",
			),
		);
		figure.draw(
			ball(hx + 6, hy - 9, 3.4, 2, "rR"),
			limb(
				[
					[hx + 6, hy - 8],
					[hx + 6, hy - 5],
				],
				1.2,
				1.2,
				"w",
			),
		);
	});
}

/** Where a hand of stone is in a moment. */
function handAt(moment: Moment, side: number): { at: Point; isOpen: boolean } {
	let { frame, isHurt, isTired, step, thrust, view } = moment;
	let [x, y] = FEET;
	let sway = (frame % 2 === 0 ? 1.4 : -1.4) * side + step * side * 3;
	let isSide = view === "side";
	let rest: Point = isSide ? [x + (side > 0 ? 27 : -29), y - 26] : [x + side * 38, y - 28];
	let up: Point = isSide ? [x + (side > 0 ? 18 : -22), y - 72] : [x + side * 34, y - 72];
	let down: Point = isSide
		? [x + (side > 0 ? 46 : 26), y - 12]
		: [x + side * 17, y + (view === "up" ? -62 : -8)];
	if (isRaising(moment)) return { at: up, isOpen: true };
	if (isTired) return { at: [rest[0], y - 10], isOpen: false };
	if (isHurt) return { at: [rest[0] + side * 5, rest[1] - 8], isOpen: true };
	if (thrust < 0)
		return {
			at: [rest[0] + (up[0] - rest[0]) * -thrust, rest[1] + (up[1] - rest[1]) * -thrust],
			isOpen: false,
		};
	if (thrust > 0)
		return {
			at: [rest[0] + (down[0] - rest[0]) * thrust, rest[1] + (down[1] - rest[1]) * thrust],
			isOpen: false,
		};
	return { at: [rest[0], rest[1] + sway], isOpen: true };
}

/** Draws him in a moment. */
function drawGnome(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let [x, y] = FEET;
	let isLit = moment.phase > 0;
	if (isDown(moment)) {
		drawHand(figure, [x - 34, y - 10], { side: -1, isOpen: false, isLit: false });
		drawHand(figure, [x + 35, y - 10], { side: 1, isOpen: false, isLit: false });
		figure.draw(
			shaped(
				[
					[x - 14, y - 6],
					[x + 12, y - 5],
				],
				[8, 7],
				"abc",
			),
		);
		drawMan(figure, [x, y - 10], { ...moment, isTired: true, thrust: 0 });
		return figure;
	}
	let lift =
		choose(-22, [moment.isTired, -13], [moment.thrust < 0, -26]) + moment.sink - moment.phase * 2;
	let hands = [-1, 1].map((side) => ({ side, isLit, ...handAt(moment, side) }));
	let isBehind = moment.view === "up" && moment.thrust > 0;
	let isSide = moment.view === "side";
	for (let { at, ...hand } of hands)
		if (isBehind || (isSide && hand.side < 0)) drawHand(figure, at, hand);
	drawRock(figure, [x, y + lift]);
	drawMan(figure, [x, y + lift - 5], moment);
	if (moment.phase > 1)
		for (let across of [-20, 20])
			figure.draw(
				flat(
					[
						[x + across - 4, y + lift - 4],
						[x + across + 4, y + lift - 4],
						[x + across * 1.2, y + lift - 19],
					],
					"y",
				),
			);
	for (let { at, ...hand } of hands)
		if (!isBehind && !(isSide && hand.side < 0)) drawHand(figure, at, hand);
	return figure;
}

/** The lord of earth. */
export const GNOME: StyleCreature = {
	head: 70,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2.2,
		rest: null,
		extras: ["drink"],
		draw: drawGnome,
		palettes: coatsOf({
			a: "#c8ac84",
			b: "#8c7058",
			c: "#544238",
			e: "#c06038",
			E: "#803828",
			g: "#ffb848",
			G: "#c07830",
			l: "#b0b0c0",
			m: "#8cb848",
			M: "#4c7838",
			q: "#4c3028",
			r: "#e85048",
			R: "#983040",
			s: "#f8c8a0",
			S: "#d08868",
			x: "#58a8e0",
			y: "#fff0a0",
		}),
	},
};
