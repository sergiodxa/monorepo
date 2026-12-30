/**
 * The circle Tiamat comes out of: a way open in the floor between two rings with the signs of her five heads. Its near
 * half is a picture of its own, painted over her, so it hides where she goes on under the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { LargeFigure } from "../../creatures/large-figure";

import { ball, flat, limb } from "../../creatures/figure";

import { onFloor, SIGNS } from "./parts";

/** Half of the circle, across and down, in measures. */
const ROUND = { across: 92, down: 17 } as const;

/** A place around the circle, at a share of its size. */
function around(share: number, turn: number): Point {
	return onFloor(Math.cos(turn) * ROUND.across * share, -Math.sin(turn) * ROUND.down * share);
}

/** A part of a ring of the circle. */
function arcOf(share: number, from: number, to: number): Point[] {
	return Array.from({ length: 33 }, (_, step) => around(share, from + ((to - from) * step) / 32));
}

/** The signs between the two rings of a half. */
function drawSigns(figure: LargeFigure, from: number): void {
	for (let step = 0; step < 10; step++) {
		let [x, y] = around(0.87, from + ((step + 0.5) / 10) * Math.PI);
		let [dark, light] = SIGNS[step % SIGNS.length]!;
		let diamond: Point[] = [
			[x - 3.4, y],
			[x, y - 1.7],
			[x + 3.4, y],
			[x, y + 1.7],
		];
		figure.mark(
			step % 2 === 0 ? ball(x, y, 2.8, 1.5, light) : flat(diamond, light),
			ball(x, y, 1, 0.7, dark),
		);
	}
}

/** Draws the circle with its far half. */
export function drawCircle(figure: LargeFigure): void {
	let middle = onFloor(0, 0);
	figure.mark(
		ball(...middle, ROUND.across * 1.04, ROUND.down * 1.06, "U"),
		ball(...middle, ROUND.across, ROUND.down, "p"),
	);
	figure.mark(
		limb(arcOf(0.98, 0, Math.PI * 2), 0.9, 0.9, "P"),
		limb(arcOf(0.76, 0, Math.PI * 2), 0.8, 0.8, "V"),
	);
	drawSigns(figure, Math.PI);
}

/** Draws the near half, with what it hides of a body `half` wide around a place. */
export function drawNearSide(figure: LargeFigure, middle: number, half: number): void {
	if (half > 0) {
		let hem = Array.from({ length: 17 }, (_, step) => {
			let turn = Math.PI * (1 - step / 16);
			return onFloor(middle + Math.cos(turn) * half, 1 - Math.sin(turn) * half * 0.19);
		});
		figure.mark(flat([...hem, ...arcOf(0.95, 0, Math.PI)], "p"));
	}
	figure.mark(
		limb(arcOf(0.98, 0, Math.PI), 0.9, 0.9, "P"),
		limb(arcOf(0.76, 0, Math.PI), 0.8, 0.8, "V"),
	);
	drawSigns(figure, 0);
}
