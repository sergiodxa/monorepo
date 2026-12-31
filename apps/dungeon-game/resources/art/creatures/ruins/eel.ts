/**
 * The eel of the flooded ruins. Part of the creatures of the ruins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { WATER } from "./water";

/** Rings of water around a place. */
function drawRipples(figure: Figure, [x, y]: Point, width: number, frame: number): void {
	let ring = (size: number, key: string): Shape => {
		return (column, row) => {
			let distance = Math.hypot((column - x) / size, (row - y) / (size * 0.36));
			return distance <= 1 && distance > 1 - 2 / size ? key : null;
		};
	};
	let grown = width + (frame % 2);
	figure.mark(ball(x, y, grown, grown * 0.36, "V"), ring(grown, "v"), ring(grown * 0.66, "u"));
}

/** The water before the foot of what comes out of it, which hides where it ends. */
function drawLap(figure: Figure, [x, y]: Point, width: number): void {
	figure.mark(
		limb(
			[
				[x - width, y],
				[x, y + 1.6],
				[x + width, y],
			],
			1.3,
			1.3,
			"v",
		),
	);
	figure.mark(
		limb(
			[
				[x - width, y - 1.4],
				[x, y],
				[x + width, y - 1.4],
			],
			0.6,
			0.6,
			"u",
		),
	);
}

/** The eel: a long neck out of the water with a crest, which strikes from above. */
function drawEel(moment: Moment): Figure {
	let { frame, isHurt, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(48, 44);
	let x = 24;
	let gather = Math.max(0, -thrust);
	let bite = Math.max(0, thrust);
	let isDown = pose === "fall" && frame === 1;
	drawRipples(figure, [x, 36], 12, frame);
	if (isDown) {
		figure.draw(
			limb(
				[
					[x - 9, 36],
					[x - 5, 32],
					[x + 1, 34],
				],
				3,
				3.4,
				"abc",
			),
		);
		figure.draw(ball(x + 6, 34, 5, 3.6, "abc"));
		figure.mark(pixels(["o.o", ".o.", "o.o"], x + 6, 32), pixels(["uvvuuvvu"], x - 6, 37));
		return figure;
	}
	let sway = step * 1.5;
	if (view === "side") {
		let head: Point = [
			x + 7 - gather * 5 + bite * 9 - (isHurt ? 4 : 0),
			14 + sink - gather * 3 + bite * 10,
		];
		let bend: Point = [x - 6 - gather * 4 + sway, 24 - bite * 3];
		let neck: Point = [x - 2 - gather * 4 + bite * 7 + sway, 13 + sink - gather * 3 + bite * 2];
		let joints: Point[] = [[x, 36], bend, neck, head];
		figure.draw(
			...[0.2, 0.5, 0.8].map((share) => {
				let [fx, fy]: Point = [
					bend[0] + (neck[0] - bend[0]) * share,
					bend[1] + (neck[1] - bend[1]) * share,
				];
				return flat(
					[
						[fx, fy - 4],
						[fx - 9, fy - 5],
						[fx, fy + 4],
					],
					"e",
				);
			}),
		);
		figure.draw(limb(curve(joints), 5, 3.8, "abc"));
		figure.mark(
			limb(
				curve(joints)
					.map(([jx, jy]): Point => [jx + 2.6, jy + 1.6])
					.slice(0, 9),
				1.3,
				1,
				"d",
			),
		);
		drawLap(figure, [x, 37], 6);
		figure.head([head[0] - 4, head[1] + 2], () => {
			let jaw = bite > 0 || pose === "signal" ? 3 : 0;
			figure.draw(
				...(jaw > 0
					? [
							limb(
								[
									[head[0] + 1, head[1] + 3],
									[head[0] + 7, head[1] + 3 + jaw],
								],
								1.8,
								1,
								"d",
							),
						]
					: []),
				ball(head[0], head[1], 5.4, 4.6, "abc"),
				limb(
					[
						[head[0] + 3, head[1] + 0.5],
						[head[0] + 8.5, head[1] + 1],
					],
					2.8,
					1.8,
					"ab",
				),
			);
			if (jaw > 0) figure.mark(pixels(["w.w.w"], head[0] + 4, Math.round(head[1] + 3)));
			drawEyes(figure, [head[0] + 1, head[1] - 2], moment, [".oo", "oxx"], 1);
		});
		return figure;
	}
	let isUp = view === "up";
	let head: Point = [x + sway, 15 + sink - gather * 4 + (isUp ? -bite * 4 : bite * 13)];
	let joints: Point[] = [
		[x, 36],
		[x - 4 + sway, 27 - gather * 2],
		[x + 2 + sway, 21 - gather * 3 + (isUp ? -bite * 3 : 0)],
		head,
	];
	let fan = (): void => {
		for (let side of [-1, 1]) {
			figure.draw(
				flat(
					[
						[head[0] + side * 3, head[1] - 4],
						[head[0] + side * 11, head[1] - 7],
						[head[0] + side * 9, head[1] - 1],
						[head[0] + side * 10, head[1] + 4],
						[head[0] + side * 3, head[1] + 3],
					],
					"e",
				),
			);
			figure.mark(
				limb(
					[
						[head[0] + side * 4, head[1] - 2],
						[head[0] + side * 9, head[1] - 5],
					],
					0.5,
					0.5,
					"d",
				),
			);
		}
	};
	figure.draw(limb(curve(joints), 5, 4, "abc"));
	if (!isUp) figure.mark(limb(curve(joints).slice(0, 9), 2, 1.6, "d"));
	drawLap(figure, [x, 37], 6);
	figure.head([head[0], head[1] + (isUp ? 5 : 2)], () => {
		fan();
		figure.draw(ball(head[0], head[1], 5.8, 5.4, "abc"));
		if (isUp) {
			figure.mark(
				limb(
					[
						[head[0], head[1] - 4],
						[head[0], head[1] + 5],
					],
					0.9,
					0.9,
					"e",
				),
			);
			return;
		}
		figure.draw(ball(head[0], head[1] + 3, 4.4, 3 + bite, "db"));
		if (thrust !== 0)
			figure.mark(
				pixels(["oooooo", "wrrrrw", ".oooo."], Math.round(head[0] - 3), Math.round(head[1] + 2)),
			);
		else
			figure.mark(pixels(["oooooo", "w....w"], Math.round(head[0] - 3), Math.round(head[1] + 3)));
		drawEyes(figure, [head[0], head[1] - 3], moment, ["oo.", "xxo", ".x."], 1);
	});
	return figure;
}

/** The eel of the flooded ruins. */
export const eel: CreatureDrawing = {
	width: 48,
	height: 44,
	feet: [24, 37],
	shadow: 0,
	rest: null,
	draw: drawEel,
	palettes: coatsOf({
		...WATER,
		a: "#78d0a8",
		b: "#30887c",
		c: "#1c4c58",
		d: "#f0e8a8",
		e: "#e89040",
		f: "#a04828",
		x: "#fff060",
		r: "#c83848",
	}),
};
