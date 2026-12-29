/**
 * The circle at the feet of who chants: two rings with letters between them and a star of the element
 * inside, which turns. It opens once, and then goes around until the spell leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellElement } from "~/app/services/game/magic/spells";

import { SPELL_ELEMENTS } from "~/app/services/game/magic/spells";

import type { Point, Shape } from "../creatures/figure";

import { ball, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import { animate, around, ring } from "./effect";
import { BRANCH_LOOKS } from "./looks/index";

/** How much lower than wide the circle is, as it lies on the floor. */
const FLATNESS = 0.6;

/** Draws the circle of an element at a share of its size and of its turn. */
function drawCircle(effect: Effect, element: SpellElement, size: number, turned: number): void {
	let { corners, floor, light, line, skip } = BRANCH_LOOKS[element].circle;
	let radius = 21 * size;
	let at = (turn: number, distance: number): Point => around(turn, distance, FLATNESS);
	let star = Array.from({ length: corners }, (_, index): Shape => {
		let start = at((index + turned) / corners - 0.25, radius * 0.7);
		return limb(
			[start, at((index + skip + turned) / corners - 0.25, radius * 0.7)],
			0.55,
			0.55,
			light,
		);
	});
	let letters = Array.from({ length: 12 }, (_, index): Shape => {
		let turn = (index - turned) / 12;
		return limb(
			[at(turn, radius * 0.8), at(turn + (index % 2 === 0 ? 0.012 : -0.012), radius * 0.9)],
			0.6,
			0.6,
			light,
		);
	});
	effect.mark(
		ball(0, 0, radius, radius * FLATNESS, floor),
		ring(radius, 1.5, line, FLATNESS),
		ring(radius * 0.76, 1.1, line, FLATNESS),
		...star,
		...letters,
	);
}

/** The opening and the turning of the circle of an element. */
function circleOf(element: SpellElement): { opens: Animation; turns: Animation } {
	let base = { width: 46, height: 30, anchor: [23, 15] as const };
	let { palette } = BRANCH_LOOKS[element].circle;
	return {
		opens: animate({ ...base, frames: 3, rate: 12, loops: false }, palette, (effect, frame) =>
			drawCircle(effect, element, [0.35, 0.7, 1.05][frame]!, frame / 3),
		),
		turns: animate({ ...base, frames: 8, rate: 10, loops: true }, palette, (effect, frame) => {
			drawCircle(effect, element, 1, frame / 8);
			for (let index = 0; index < 5; index++) {
				let up = ((frame / 8 + index * 0.382) % 1) * 12;
				let [x, y] = around(index / 5 + 0.1, 17, FLATNESS);
				effect.mark(ball(x, y - up, 0.6, 0.6, BRANCH_LOOKS[element].circle.light));
			}
		}),
	};
}

/** The circles by element. They go under the figure, by its feet. */
export const CHANT_CIRCLES = Object.fromEntries(
	SPELL_ELEMENTS.map((element) => [element, circleOf(element)]),
) as Readonly<Record<SpellElement, { opens: Animation; turns: Animation }>>;

/** How many times larger than the one of a chant the circle of a sanctuary is, and how many moments it takes to turn. */
const SANCTUARY = { size: 2.7, frames: 12, rate: 5 } as const;

/** The circles on the floor of the sanctuaries, by element, which never stop turning. */
export const SANCTUARY_CIRCLES = Object.fromEntries(
	SPELL_ELEMENTS.map((element) => {
		let { frames, rate, size } = SANCTUARY;
		let { light, palette } = BRANCH_LOOKS[element].circle;
		let base = { width: 120, height: 78, anchor: [60, 42] as const };
		let turning = animate({ ...base, frames, rate, loops: true }, palette, (effect, frame) => {
			drawCircle(effect, element, size, frame / frames);
			for (let index = 0; index < 9; index++) {
				let up = ((frame / frames + index * 0.382) % 1) * 16;
				let [x, y] = around(index / 9 + 0.05, 50, FLATNESS);
				effect.mark(ball(x, y - up, 0.8, 0.8, light));
			}
		});
		return [element, turning];
	}),
) as Readonly<Record<SpellElement, Animation>>;
