/**
 * A lit circle on the floor, that breathes and lets motes of light go up. One of the animations of the magic
 * of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, flat } from "../../creatures/figure";
import { LIGHT, animate, around, ring, scatter } from "../effect";

import { star } from "./star";

/** Motes that rise, one after another, from anywhere in a circle; each one starts over when it goes out. */
function motes(radius: number, count: number, time: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let life = (time + scatter(index, 51)) % 1;
		let [x, y] = around(index * 0.382, radius * Math.sqrt((index + 0.5) / count) * 0.9);
		let size = 1.3 * Math.sin(life * Math.PI);
		let at: Point = [x, y - life * 13];
		if (size < 0.5) return [];
		return index % 4 === 0 ? star(at, size * 2.2, "y") : [ball(...at, size * 0.8, size * 0.8, "Y")];
	}).flat();
}

/** The signs of the circle: a sun with straight and thin rays between two rings. */
function drawSeal(radius: number, turn: number): Shape[] {
	let inner = radius * 0.62;
	let points = Array.from({ length: 12 }, (_, index) => {
		let middle = index / 12 + turn;
		let isLong = index % 2 === 0;
		return flat(
			[
				around(middle - 0.028, inner),
				around(middle, isLong ? radius * 0.86 : radius * 0.76),
				around(middle + 0.028, inner),
			],
			isLong ? "Y" : "h",
		);
	});
	return [
		ring(radius, 1.7, "y"),
		ring(radius - 3.2, 0.8, "Y", 1, 24, turn),
		ring(inner, 1.1, "y"),
		...points,
	];
}

/** A lit circle on the floor, that breathes and lets motes of light go up. */
export function lit(radius: number): Animation {
	let size = radius * 2 + 8;
	let frames = 8;
	return animate(
		{
			width: size,
			height: size + 12,
			anchor: [size / 2, size / 2 + 12],
			frames,
			rate: 8,
			loops: true,
		},
		LIGHT,
		(effect, frame) => {
			let time = frame / frames;
			let breath = Math.sin(time * Math.PI * 2) * 0.05;
			effect.mark(ball(0, 0, radius, radius, "D"));
			effect.mark(ball(0, 0, radius * (0.55 + breath), radius * (0.55 + breath), "d"));
			effect.mark(...drawSeal(radius, time / 12));
			effect.mark(...motes(radius, Math.round(radius * 0.5), time));
		},
	);
}
