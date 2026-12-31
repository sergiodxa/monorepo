/**
 * The wasp of the buried forest. Part of the creatures of the forest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, limb, pixels } from "../figure";

/** The wasp: a striped abdomen that ends in a sting, and wings that never stop. */
function drawWasp(moment: Moment): Figure {
	let { frame, isHurt, sink, thrust, view } = moment;
	let figure = new Figure(32, 29);
	let stab = Math.max(0, thrust);
	let curl = Math.max(0, -thrust);
	let isRaised = frame % 2 === 0 && !isHurt;
	let y = 11 + sink * 1.2;
	let stripe = (shape: Shape, isStriped: (x: number, y: number) => boolean): Shape => {
		return (x, row) => {
			let key = shape(x, row);
			if (key === null) return null;
			if (!isStriped(x, row)) return key;
			return key === "c" ? "o" : "e";
		};
	};
	if (view === "side") {
		let x = 17 + stab * 1.6;
		let tail: Point = [x - 6.4 + stab * 7 + curl * 3.2, y + 7 + curl * 1.2 - stab * 0.8];
		let middle: Point = [x - 6.4 + stab * 2.4, y + 3.2];
		figure.draw(
			limb(
				[tail, [tail[0] + 0.8 + stab * 4 + curl * 2.4, tail[1] + 4.2 - stab * 2.4]],
				1,
				0.5,
				"w",
			),
		);
		figure.draw(
			stripe(limb([[x - 1.6, y + 0.8], middle, tail], 3.7, 2.1, "abc"), (column, row) => {
				return Math.floor((Math.hypot(column - x, row - y) + 1) / 2.2) % 2 === 1;
			}),
		);
		for (let leg of [0, 3]) {
			figure.draw(
				limb(
					[
						[x + leg, y + 3],
						[x + leg - 1, y + 6.4],
						[x + leg + 0.6, y + 8],
					],
					0.7,
					0.6,
					"e",
				),
			);
		}
		figure.draw(ball(x + 1.6, y + 0.8, 4, 3.5, "def"));
		figure.head([x + 3.2, y + 2.4], () => {
			figure.draw(ball(x + 6.4, y + 0.8, 3.9, 3.9, "abc"));
			figure.draw(
				limb(
					[
						[x + 7.2, y - 2.4],
						[x + 8.8, y - 5.6],
						[x + 11.2, y - 5.6],
					],
					0.5,
					0.5,
					"e",
				),
			);
			figure.draw(ball(x + 7.6, y, 1.9, 2.4, isHurt ? "f" : "x"));
			figure.mark(pixels(["w"], Math.round(x + 6.4), Math.round(y - 1.6)));
		});
		let tip: Point = isRaised ? [x - 4.8, y - 8] : [x - 8.8, y - 2.4];
		figure.draw(limb([[x + 0.8, y - 1.6], tip], 1.2, 2.9, "wzZ"));
		return figure;
	}
	let isUp = view === "up";
	let wings = (): void => {
		for (let side of [-1, 1]) {
			let tip: Point = isRaised ? [16 + side * 9.6, y - 5.6] : [16 + side * 11.2, y + 1.6];
			figure.draw(limb([[16 + side * 2.4, y], tip], 1.2, 3, "wzZ"));
		}
	};
	let striped = (from: Point, to: Point): Shape =>
		stripe(
			limb([from, to], 4, 2, "abc"),
			(_, row) => Math.floor((row - from[1] + 20) / 2.2) % 2 === 1,
		);
	if (!isUp) wings();
	let end: Point = [16, isUp ? y + 8.8 - stab * 5.6 : y + 8.8 + stab * 2.4 - curl * 2.4];
	figure.draw(limb([end, [16, end[1] + (isUp && stab > 0 ? 2.4 : 4.2)]], 1, 0.5, "w"));
	figure.draw(striped([16, y + 3.2], end));
	figure.draw(ball(16, y + 0.8, 4.3, 3.7, "def"));
	if (isUp) wings();
	let head = isUp ? y - 3.2 - stab * 1.6 : y - 0.8 + curl * 0.8;
	figure.head([16, head + 3.2], () => {
		for (let side of [-1, 1]) {
			figure.draw(
				limb(
					[
						[16 + side * 1.6, head - 2.4],
						[16 + side * 3.2, head - 6.4],
						[16 + side * 5, head - 6.4],
					],
					0.5,
					0.5,
					"e",
				),
			);
		}
		figure.draw(ball(16, head, 4.5, 3.9, "abc"));
		if (!isUp) {
			figure.draw(
				ball(13.1, head, 1.9, 2.4, isHurt ? "f" : "x"),
				ball(18.9, head, 1.9, 2.4, isHurt ? "f" : "x"),
			);
			figure.mark(
				pixels(["w"], 12, Math.round(head - 1.6)),
				pixels(["w"], 18, Math.round(head - 1.6)),
			);
			figure.mark(pixels(["oo"], 15, Math.round(head + 2)));
		}
	});
	return figure;
}

/** The wasp of the buried forest. */
export const wasp: CreatureDrawing = {
	width: 32,
	height: 29,
	feet: [16, 26],
	shadow: 0.5,
	lift: 8,
	rest: "back",
	draw: drawWasp,
	palettes: coatsOf(
		{
			a: "#fff088",
			b: "#f0b828",
			c: "#a86818",
			d: "#a07048",
			e: "#3c2c34",
			f: "#543028",
			z: "#d0ecf8",
			Z: "#88b4d0",
			x: "#c02838",
		},
		{
			strong: { e: "#2c1c38", x: "#ff4b4b" },
			rare: { e: "#2c4868" },
			"rare-strong": { e: "#482868" },
		},
	),
};
