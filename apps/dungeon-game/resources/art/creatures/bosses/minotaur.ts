/**
 * The boss of the caves. Part of the guards of the stairs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { drawBiped } from "../biped";
import { HEAVY, coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, pixels, reach, rod } from "../figure";
import { drawEyes } from "../human";

import { kneel } from "./kneel";

/** Drops of sweat beside a head, for one out of breath. */
export function drawSweat(figure: Figure, [x, y]: Point, { frame, isTired }: Moment): void {
	if (!isTired) return;
	let drop = ["i.", "ij", "jj"];
	figure.mark(pixels(drop, x + 3, y - 2 + frame * 2), pixels(drop, x - 5, y + 1 - frame * 2));
}

/** The Minotaur's head: long horns, a wide muzzle with a ring, and a mane that joins the shoulders. */
function drawBull(figure: Figure, at: Point, moment: Moment): void {
	let { phase, pose, thrust, view } = moment;
	let isSide = view === "side";
	/** The charge goes with the horns ahead, so the head comes down with it. */
	let low = phase === 0 ? Math.max(0, thrust) * 9 - Math.min(0, thrust) * 4 : 0;
	let [x, y]: Point = [
		at[0] + (isSide ? low * 0.8 : 0),
		at[1] + (view === "up" ? low * 0.2 : low) + (moment.isTired ? 4 : 0),
	];
	let horn = (side: number): Shape => {
		let isBroken = side > 0 && phase === 2;
		let out = isSide ? 1 : side;
		let points: Point[] = isSide
			? [
					[x + side * 2, y - 6],
					[x + 5 + side, y - 11 + low * 0.5],
					[x + 12 + side, y - 13 + low],
				]
			: [
					[x + side * 7, y - 5],
					[x + side * 15, y - 7 + low * 0.3],
					[x + side * 17, y - 16 + low * 1.1],
				];
		if (isBroken)
			points = [
				points[0]!,
				[(points[0]![0] + points[1]![0]) / 2 + out, points[1]![1] + 0.5],
				points[1]!,
			];
		return limb(curve(points), 3.2, isBroken ? 2.2 : 0.7, "dde");
	};
	if (isSide) figure.draw(horn(-1));
	figure.draw(
		ball(x - (isSide ? 5 : 0), y + 1, isSide ? 8 : 12, 10, "f"),
		...[-2, -1, 0, 1, 2].map((tuft) => {
			let base = x - (isSide ? 5 : 0) + tuft * (isSide ? 3 : 5);
			return flat(
				[
					[base - 3.5, y + 6],
					[base + 3.5, y + 6],
					[base + tuft, y + 14],
				],
				"f",
			);
		}),
	);
	if (!isSide) figure.draw(horn(-1), horn(1));
	for (let side of isSide ? [-1] : [-1, 1]) {
		figure.draw(
			flat(
				[
					[x + side * 6, y - 3],
					[x + side * 14, y - 1],
					[x + side * 7, y + 3],
				],
				"b",
			),
		);
	}
	figure.draw(ball(x, y, 9, 8.4, "abc"));
	figure.draw(
		flat(
			[
				[x - 6, y - 5],
				[x - 3, y - 10],
				[x, y - 8],
				[x + 3, y - 10],
				[x + 6, y - 5],
				[x + 2, y - 3],
				[x - 2, y - 3],
			],
			"f",
		),
	);
	if (view === "up") return;
	if (isSide) {
		figure.draw(horn(1));
		figure.draw(ball(x + 7.5, y + 4, 5.6, 4.6, "dde"));
		figure.mark(
			pixels(["oo", "oo"], x + 10, y + 2),
			pixels(thrust === 0 ? ["ooooo"] : ["oooooo", ".wowow"], x + 6, y + 6),
		);
		figure.draw(
			limb(
				[
					[x + 12, y + 6],
					[x + 12, y + 9],
					[x + 9.5, y + 9],
				],
				0.7,
				0.7,
				"y",
			),
		);
	} else {
		figure.draw(ball(x, y + 5, 7, 4.8, "dde"));
		figure.mark(
			pixels(["oo....oo", ".o....o."], x - 4, y + 3),
			pixels(
				thrust === 0 ? ["oooooo"] : ["oooooooo", ".wo..ow."],
				x - (thrust === 0 ? 3 : 4),
				y + 7,
			),
		);
		figure.draw(
			limb(
				curve([
					[x - 2, y + 5.5],
					[x - 2.5, y + 8.5],
					[x, y + 9.8],
					[x + 2.5, y + 8.5],
					[x + 2, y + 5.5],
				]),
				0.7,
				0.7,
				"y",
			),
		);
	}
	let open = phase === 2 ? ["ooo.", "xxxo", ".xx."] : ["ooo.", "xxo.", ".xx."];
	drawEyes(figure, [x + (isSide ? 1 : 0), y - 3], moment, open, 1.5);
	if (phase > 0)
		figure.mark(
			limb(
				[
					[x - 6, y - 4],
					[x - 3, y + 2],
				],
				0.6,
				0.6,
				"r",
			),
		);
	if (pose === "signal" || (pose === "attack" && phase === 0)) {
		/** Breath from its nose tells that the charge comes. */
		let puff = isSide
			? [[x + 16, y + 5]]
			: [
					[x - 9, y + 8],
					[x + 9, y + 8],
				];
		for (let [px, py] of puff)
			figure.mark(ball(px!, py!, 2.6, 1.8, "w"), ball(px! + 2, py! + 2, 1.6, 1.2, "w"));
	}
	drawSweat(figure, [x - 11, y - 6], moment);
}

/** A double axe, as tall as its bearer's chest. */
function drawAxe(figure: Figure, hand: Point, angle: number): void {
	figure.draw(rod(hand, angle, -8, 20, 1.4, "kK"));
	for (let side of [-1, 1]) {
		let at = (along: number, out: number): Point =>
			reach(reach(hand, angle, along), angle + 90 * side, out);
		figure.draw(
			flat([at(12, 1), at(8, 9), at(14, 11), at(20, 9), at(16, 1)], side < 0 ? "n" : "m"),
		);
		figure.mark(limb([at(9.5, 8.6), at(14, 10), at(18.5, 8.6)], 0.8, 0.8, "w"));
	}
	figure.draw(ball(...reach(hand, angle, 14), 2, 2, "yK"));
}

/** The body of the Minotaur in a phase of the fight. */
function minotaurIn(phase: number): Biped {
	return {
		x: 50,
		feet: 72,
		leg: { length: 13, width: 4.6, apart: 7, tones: "fgg", foot: "hH" },
		torso: { width: 14, height: 12, tones: "abc" },
		arm: { length: 18, width: 4.4, tones: "abc", hand: "abc" },
		shoulders: 13.5,
		neck: 9,
		style: phase === 2 ? "swing" : "claw",
		head: drawBull,
		clothes: (figure, [x, y], { view }) => {
			if (view !== "up") {
				let side = view === "side" ? 4 : 0;
				figure.mark(
					limb(
						[
							[x - 7 + side, y - 1],
							[x - 1 + side, y + 1],
						],
						0.6,
						0.6,
						"c",
					),
					limb(
						[
							[x + 1 + side, y + 1],
							[x + 7 + side * 0.5, y - 1],
						],
						0.6,
						0.6,
						"c",
					),
					limb(
						[
							[x + side, y + 1],
							[x + side, y + 7],
						],
						0.6,
						0.6,
						"c",
					),
				);
			}
			figure.draw(
				flat(
					[
						[x - 12, y + 7],
						[x + 12, y + 7],
						[x + 11, y + 13],
						[x + 4, y + 13],
						[x, y + 18],
						[x - 4, y + 13],
						[x - 11, y + 13],
					],
					"q",
				),
			);
			figure.draw(
				limb(
					[
						[x - 11, y + 7.5],
						[x + 11, y + 7.5],
					],
					1.6,
					1.6,
					"kK",
				),
			);
			if (view !== "up") figure.draw(ball(x + (view === "side" ? 5 : 0), y + 7.5, 2.6, 2.4, "yK"));
			if (phase > 0)
				figure.mark(
					limb(
						[
							[x + 3, y - 6],
							[x + 8, y - 1],
						],
						0.7,
						0.7,
						"r",
					),
					limb(
						[
							[x + 5, y - 7],
							[x + 10, y - 3],
						],
						0.7,
						0.7,
						"r",
					),
				);
			if (phase > 1)
				figure.mark(
					limb(
						[
							[x - 9, y + 1],
							[x - 4, y + 5],
						],
						0.8,
						0.8,
						"r",
					),
				);
		},
		back: (figure, [x, y], { step, view }) => {
			let way = view === "side" ? -1 : 1;
			let end: Point = [x + way * (19 + step), y + 16];
			figure.draw(
				limb(curve([[x + way * 8, y + 8], [x + way * 16, y + 7], end]), 1.3, 1, "b"),
				ball(end[0], end[1] + 1, 2.4, 3.2, "f"),
			);
		},
		held: (figure, hand, angle) => {
			if (phase === 2) drawAxe(figure, hand, angle);
			else drawWrist(figure, hand);
		},
		other: (figure, hand) => drawWrist(figure, hand),
	};
}

/** A fist under a bracer with studs. */
function drawWrist(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y - 2, 5, 2.6, "kK"), ball(x, y + 1.6, 5.2, 4.6, "abc"));
	figure.mark(pixels(["y.y.y"], x - 2, y - 2));
}

const MINOTAUR = [minotaurIn(0), minotaurIn(1), minotaurIn(2)];

/** Draws the Minotaur, which runs with its arms low when it charges, so its horns are what comes. */
function drawMinotaur(moment: Moment): Figure {
	let figure = new Figure(100, 80);
	let build = MINOTAUR[Math.min(2, moment.phase)]!;
	let charges = moment.phase === 0 && moment.thrust !== 0 && !moment.isHurt;
	if (!charges) return drawBiped(figure, build, kneel(moment));
	let isLunging = moment.pose === "attack" && moment.step === 0 && moment.sink === 0;
	let step = isLunging ? 1 - moment.frame * 2 : moment.step;
	let head = { ...build, head: (into: Figure, at: Point) => drawBull(into, at, moment) };
	return drawBiped(figure, head, { ...moment, thrust: 0, sink: 2, step });
}

/** The boss of the caves. */
export const minotaur: CreatureDrawing = {
	width: 100,
	height: 80,
	feet: [50, 72],
	shadow: 2.8,
	rest: "side",
	extras: [...HEAVY, "rush"],
	draw: drawMinotaur,
	palettes: coatsOf(
		{
			a: "#d08c58",
			b: "#985030",
			c: "#5c2c28",
			d: "#fff0d0",
			e: "#c8a078",
			f: "#4c2830",
			g: "#341c28",
			h: "#706070",
			H: "#403444",
			i: "#e0fbff",
			j: "#78c8e8",
			k: "#a86c38",
			K: "#5c3820",
			m: "#8898b8",
			n: "#d0dcf0",
			q: "#a83040",
			r: "#e83848",
			x: "#ff5838",
			y: "#ffd860",
		},
		{
			strong: { d: "#e8ecf8", e: "#98a4c4", f: "#282c48", g: "#1c1c34", q: "#7c2848" },
			rare: { d: "#fffce8", e: "#e0b870", f: "#286478", g: "#1c4458" },
			"rare-strong": { d: "#fffce8", e: "#e0b870", f: "#4c2c80", g: "#341c5c" },
		},
	),
};
