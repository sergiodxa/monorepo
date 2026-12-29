/**
 * What a breath leaves on the floor for a while: a puddle, frost, a pool of shadow and sprouts that grab the feet.
 * Each is drawn for the circle a blow is drawn for and grows with what left it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import { ball, curve, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, DARKNESS, ICE, patch, ring, scatter, splinter, WATER } from "./effect";

/** The radius they are drawn for, in units. */
const RADIUS = 20;

/** How each one plays, for as long as it stays. */
const LYING = {
	width: 52,
	height: 48,
	anchor: [26, 24],
	frames: 4,
	rate: 5,
	loops: true,
} as const;

/** The colors of the sprouts and of the earth they come out of. */
const SPROUT: Palette = {
	o: "#142a1c",
	a: "#c4f078",
	b: "#64b048",
	c: "#2c6838",
	d: "#2c502c70",
	D: "#2c502c40",
};

/** What stays on the floor, by its kind. */
export const LEFT_BEHIND = {
	/** Shallow water with a glint that comes and goes. */
	puddle: animate(LYING, WATER, (effect, frame) => {
		effect.mark(patch(RADIUS, "G", "g"));
		effect.mark(ring(5 + frame * 3, 0.9, "h", 0.8, 5, frame * 0.07));
		effect.mark(ball(-7, -7, 4 - (frame % 2), 1.2, "h"));
	}),
	/** A sheet of ice with some short points at its edge. */
	frost: animate(LYING, ICE, (effect, frame) => {
		effect.mark(patch(RADIUS, "g", "h"));
		for (let turn of [0.06, 0.4, 0.71]) {
			effect.mark(limb([around(turn, 3), around(turn + 0.04, 14)], 0.9, 0.4, "w"));
		}
		for (let index = 0; index < 5; index++) {
			let [x, y] = around((index + 0.3) / 5, 15);
			effect.draw(...splinter([x, y - 2], x * 0.006, 3.4, 1.8, "i", "j"));
		}
		let [x, y] = around(frame / 4 + 0.1, 9);
		effect.mark(ball(x, y, 1, 1, "w"));
	}),
	/** Shadow that swells and curls over the floor. */
	shade: animate(LYING, DARKNESS, (effect, frame) => {
		effect.mark(patch(RADIUS, "G", "d"));
		for (let index = 0; index < 6; index++) {
			let turn = index / 6 + frame * 0.02;
			let size = 5 + Math.sin(((frame + index) / 4) * Math.PI * 2) * 1.2;
			let [x, y] = around(turn, 10);
			effect.mark(ball(x, y - 1, size, size * 0.8, "K"));
			effect.mark(ball(x - 1, y - 2.4, size * 0.5, size * 0.35, "V"));
		}
	}),
	/** Shoots with two leaves that lean one way and the other. */
	sprouts: animate(LYING, SPROUT, (effect, frame) => {
		effect.mark(patch(RADIUS, "d", "D"));
		let feet = Array.from({ length: 8 }, (_, index) =>
			around(index / 8 + scatter(index, 2) * 0.05, index % 2 === 0 ? 14 : 6),
		);
		for (let [x, y] of feet.sort((one, other) => one[1] - other[1])) {
			let lean = Math.sin((frame / 4) * Math.PI * 2 + x) * 1.2;
			let tip: [number, number] = [x + lean, y - 6];
			effect.draw(limb(curve([[x, y], [x + lean * 0.3, y - 3], tip]), 1, 0.7, "bc"));
			effect.draw(
				ball(tip[0] - 2.4, tip[1] - 0.6, 2.6, 1.5, "ab"),
				ball(tip[0] + 2.4, tip[1] - 1, 2.6, 1.5, "ab"),
			);
		}
	}),
} as const satisfies Readonly<Record<string, Animation>>;
