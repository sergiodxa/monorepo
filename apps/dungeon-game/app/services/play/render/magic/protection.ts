/**
 * How protection is drawn in a room: the shield of light ahead of the character, the ones that stand side by side in the
 * floor, and the face that turns to stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellZone } from "~/app/services/game/magic/field";
import type { Facing } from "~/app/services/game/types";

import { boonOf } from "~/app/services/game/magic/boons";
import { BARRIER, GAZE } from "~/app/services/game/magic/branches/protection/balance";

import type { Brush, Scene, Standing } from "../scene";

import { drawEffectAt } from "../studio";

import type { BranchDrawing, SpellLight } from "./drawing";

import { burstAt } from "./drawing";

/** The distance between two shields of a wall, in units. */
const APART = 14;

/** The seconds a shield takes to come out of the floor and to go back, and between it and its neighbor. */
const RISES = { up: 0.28, down: 0.33, wave: 0.03 } as const;

/** The radius the light of a gaze is drawn for. */
const SEEN = 38;

/** How high over the character the face opens. */
const OVER = 34;

/** Where the shield of light is from the feet of the character, which of its sides shows, and what it covers. */
const AHEAD: Readonly<
	Record<Facing, { x: number; y: number; name: "edge" | "front"; sorts: number }>
> = {
	down: { x: 0, y: -3, name: "front", sorts: 1 },
	up: { x: 0, y: -18, name: "front", sorts: -1 },
	left: { x: -14, y: -10, name: "edge", sorts: 1 },
	right: { x: 14, y: -10, name: "edge", sorts: 1 },
};

/** How much of a barrier shows: less with each hit it stops, and it blinks before it ends. */
function presence(
	{ left, uses }: { left: number; uses: number },
	{ effects, time }: Scene,
): number {
	let whole = 0.6 + 0.4 * Math.min(1, uses / BARRIER.stops);
	if (left > 0.8 || effects.calm) return whole;
	return Math.floor(time * 10) % 2 === 0 ? whole * 0.45 : whole;
}

/** The shield of light in front of the character. */
function barrierOf(brush: Brush, scene: Scene): Standing[] {
	let { hero } = scene.game;
	let barrier = boonOf(hero, "barrier");
	if (barrier === null || barrier.uses <= 0) return [];
	let { name, sorts, x, y } = AHEAD[hero.facing];
	let play = { time: scene.time, opacity: presence(barrier, scene) };
	let at = { x: hero.x + x, y: hero.y + y };
	return [{ y: hero.y + sorts, draw: () => void drawEffectAt(brush, `barrier/${name}`, at, play) }];
}

/** The light of that shield. */
function lightsOf({ game: { hero } }: Scene): SpellLight[] {
	let barrier = boonOf(hero, "barrier");
	if (barrier === null || barrier.uses <= 0) return [];
	let { x, y } = AHEAD[hero.facing];
	return [{ glow: "protection", x: hero.x + x, y: hero.y + y, size: 0.45 }];
}

/** The shields of a wall, each at its turn, from the middle to its ends. */
function shieldsOf(brush: Brush, { half, length, time, x, y }: SpellZone): Standing[] {
	let long = Math.hypot(half.x, half.y) * 2;
	let count = Math.max(3, Math.round(long / APART) + 1);
	return Array.from({ length: count }, (_, index) => {
		let share = (index / (count - 1)) * 2 - 1;
		let at = { x: x + half.x * share, y: y + half.y * share };
		let since = time - Math.abs(share) * (count / 2) * RISES.wave;
		let left = length - time;
		let draw = () => {
			if (since < 0) return;
			if (since < RISES.up) drawEffectAt(brush, "shield-wall/rise", at, { time: since });
			else if (left < RISES.down) {
				drawEffectAt(brush, "shield-wall/ends", at, { time: RISES.down - left });
			} else drawEffectAt(brush, "shield-wall/shield", at, { time: time + index * 0.13 });
		};
		return { y: at.y, draw };
	});
}

/** How protection draws what its spells do in a room. */
export const PROTECTION_DRAWING: BranchDrawing<"protection"> = {
	zones: { shields: { draw: shieldsOf, light: ({ x, y }) => ({ x, y: y - 8, size: 0.7 }) } },
	falls: {},
	explosions: {
		barrier: (event) => [burstAt("barrier/impact", event, (event.radius ?? SEEN) / SEEN)],
		"medusa-gaze": (event) => {
			let { radius = SEEN, x, y } = event;
			let seen = burstAt("medusa-gaze/impact", event, radius / SEEN);
			if (radius !== GAZE.places[0].radius) return [seen];
			return [seen, { name: "medusa-gaze/face", x, y: y - OVER, size: 1 }];
		},
	},
	shines: { "medusa-gaze/impact": null },
	carried: { draw: barrierOf, lights: lightsOf },
};
