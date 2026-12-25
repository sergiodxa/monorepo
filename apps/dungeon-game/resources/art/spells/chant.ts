/**
 * The circle at the feet of who chants: two rings with letters between them and a star of the element
 * inside, which turns. It opens once, and then goes around until the spell leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellElement } from "~/app/services/game/magic/spells";

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import {
	animate,
	around,
	DARKNESS,
	EARTH,
	FIRE,
	ICE,
	LIGHT,
	LIGHTNING,
	NECROMANCY,
	ring,
	WIND,
} from "./effect";

/** How the circle of each element looks: its colors from the floor to its light, and the star inside. */
const CIRCLES: Readonly<
	Record<
		SpellElement,
		{ palette: Palette; floor: string; line: string; light: string; corners: number; skip: number }
	>
> = {
	fire: { palette: FIRE, floor: "D", line: "r", light: "f", corners: 3, skip: 1 },
	ice: { palette: ICE, floor: "D", line: "j", light: "w", corners: 6, skip: 2 },
	lightning: { palette: LIGHTNING, floor: "D", line: "v", light: "y", corners: 8, skip: 2 },
	wind: { palette: WIND, floor: "D", line: "j", light: "w", corners: 5, skip: 1 },
	earth: { palette: EARTH, floor: "D", line: "r", light: "w", corners: 4, skip: 1 },
	light: { palette: LIGHT, floor: "D", line: "Y", light: "w", corners: 12, skip: 5 },
	darkness: { palette: DARKNESS, floor: "d", line: "P", light: "p", corners: 5, skip: 2 },
	necromancy: { palette: NECROMANCY, floor: "D", line: "S", light: "b", corners: 7, skip: 3 },
};

/** How much lower than wide the circle is, as it lies on the floor. */
const FLATNESS = 0.6;

/** Draws the circle of an element at a share of its size and of its turn. */
function drawCircle(effect: Effect, element: SpellElement, size: number, turned: number): void {
	let { corners, floor, light, line, skip } = CIRCLES[element];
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
	let { palette } = CIRCLES[element];
	return {
		opens: animate({ ...base, frames: 3, rate: 12, loops: false }, palette, (effect, frame) =>
			drawCircle(effect, element, [0.35, 0.7, 1.05][frame]!, frame / 3),
		),
		turns: animate({ ...base, frames: 8, rate: 10, loops: true }, palette, (effect, frame) => {
			drawCircle(effect, element, 1, frame / 8);
			for (let index = 0; index < 5; index++) {
				let up = ((frame / 8 + index * 0.382) % 1) * 12;
				let [x, y] = around(index / 5 + 0.1, 17, FLATNESS);
				effect.mark(ball(x, y - up, 0.6, 0.6, CIRCLES[element].light));
			}
		}),
	};
}

/** The circles by element. They go under the figure, by its feet. */
export const CHANT_CIRCLES: Readonly<Record<SpellElement, { opens: Animation; turns: Animation }>> =
	{
		fire: circleOf("fire"),
		ice: circleOf("ice"),
		lightning: circleOf("lightning"),
		wind: circleOf("wind"),
		earth: circleOf("earth"),
		light: circleOf("light"),
		darkness: circleOf("darkness"),
		necromancy: circleOf("necromancy"),
	};
