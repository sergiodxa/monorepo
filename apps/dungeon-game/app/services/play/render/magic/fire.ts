/**
 * How fire is drawn in a room: a wall of flames, rocks that come down from the sky, and the floor they
 * leave burning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellFall, SpellZone } from "~/app/services/game/magic/field";

import type { Brush, Standing } from "../scene";

import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { burstAt, groundOf, playOf } from "./drawing";

/** The distance between two flames of a wall, in units. */
const FLAMES_APART = 10;

/** How high a meteor starts, and how far to a side for each unit it falls. */
const SKY = { height: 150, lean: 0.35 } as const;

/** How far a meteor still is from where it lands. */
function aboveOf({ length, time }: SpellFall): { x: number; y: number } {
	let left = SKY.height * (1 - Math.min(1, time / length));
	return { x: left * SKY.lean, y: -left };
}

/** The flames of a wall, each at its turn, from one of its ends to the other. */
function flamesOf(brush: Brush, zone: SpellZone): Standing[] {
	let { half, length, time, x, y } = zone;
	let long = Math.hypot(half.x, half.y) * 2;
	let count = Math.max(2, Math.round(long / FLAMES_APART) + 1);
	return Array.from({ length: count }, (_, index) => {
		let share = (index / (count - 1)) * 2 - 1;
		let at = { x: x + half.x * share, y: y + half.y * share };
		let { opacity = 1 } = playOf(zone);
		let draw = () => {
			if (time < 1 / 3) drawEffectAt(brush, "wall-of-flames/rise", at, { time });
			else if (length - time < 1 / 3) {
				drawEffectAt(brush, "wall-of-flames/ends", at, { time: 1 / 3 - (length - time), opacity });
			} else drawEffectAt(brush, "wall-of-flames/area", at, { time: time + index / 9 });
		};
		return { y: at.y, draw };
	});
}

/** A rock on its way down, and its shadow where it will land. */
function meteorOf(brush: Brush, fall: SpellFall): Standing[] {
	let { radius, time, x, y } = fall;
	let above = aboveOf(fall);
	let rock = { x: x + above.x, y: y + above.y };
	return [
		{ y: FLOOR, draw: () => void drawEffectAt(brush, "meteor/shadow", { x, y }, { time }) },
		{ y: y + radius, draw: () => void drawEffectAt(brush, "meteor/flight", rock, { time }) },
	];
}

/** How fire draws what its spells do in a room. */
export const FIRE_DRAWING: BranchDrawing<"fire"> = {
	zones: { wall: { draw: flamesOf }, fire: groundOf("meteor/area", 30) },
	falls: {
		meteor: {
			draw: meteorOf,
			light: (fall) => {
				let above = aboveOf(fall);
				return { x: fall.x + above.x, y: fall.y + above.y, size: 0.7 };
			},
		},
	},
	explosions: { fireball: (event) => [burstAt("fireball/explosion", event)] },
};
