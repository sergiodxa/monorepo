/**
 * Where the bubble of a foe that has just noticed the character goes: over its head, clear of the
 * panels of the screen, and beside the bubbles of the foes that woke up with it, so all can be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, FoeSpecies, Vector } from "~/app/services/game/types";

import { HEADS as CREATURE_HEADS } from "~/resources/art/creatures/heads";

import { grownBy } from "./foe-size";

/** The size of a bubble and of its tail, whose first row lies over the edge of the bubble, in units. */
export const BUBBLE = { width: 11, height: 11, tail: 2 } as const;

/** The height of a head over its feet, in units, for a species that has none of its own yet. */
const HEAD = 25;

/** How high the head of each species is over its feet, in units. */
const HEADS: Readonly<Partial<Record<Foe["species"], number>>> = {
	skeleton: 25,
	archer: 25,
	guard: 25,
	bat: 22,
	...CREATURE_HEADS,
};

/** How far a bubble may go from its place to leave the others in sight, the nearest first, in units. */
const STEPS: ReadonlyArray<Vector> = [0, -12, -24]
	.flatMap((y) => [0, -4, 4, -8, 8, -12, 12, -16, 16].map((x) => ({ x, y })))
	.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));

/** Some room that a bubble has to fit in, or stay out of, in units of the screen. */
export interface Area {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/** A bubble by its upper left corner, and the middle of its tail, which points at the head. */
export interface Bubble extends Vector {
	foe: Foe;
	tail: number;
}

/** How far over its feet the head of a species ends, in pixels. */
export function headOf(species: FoeSpecies): number {
	return HEADS[species] ?? HEAD;
}

/** Whether a bubble by its upper left corner touches an area. */
function touches({ x, y }: Vector, area: Area): boolean {
	return (
		x < area.right &&
		x + BUBBLE.width > area.left &&
		y < area.bottom &&
		y + BUBBLE.height + BUBBLE.tail > area.top
	);
}

/**
 * Places the bubble of each foe that has just noticed the character, the nearest to the viewer first.
 *
 * @param foes - The foes of the room.
 * @param origin - Where the room is on the screen.
 * @param screen - The part of the screen in sight.
 * @param panels - What lies over the room, which no bubble goes under.
 */
export function placeBubbles(
	foes: ReadonlyArray<Foe>,
	origin: Vector,
	screen: Area,
	panels: ReadonlyArray<Area>,
): Bubble[] {
	let placed: Bubble[] = [];
	let awake = foes.filter(({ noticed }) => noticed > 0);
	for (let foe of awake.sort((a, b) => b.y - a.y)) {
		let warning = foe.action.kind === "windup" ? 10 : 0;
		let head = headOf(foe.species) * grownBy(foe) + warning;
		let middle = origin.x + foe.x;
		let from = {
			x: Math.round(middle - BUBBLE.width / 2),
			y: Math.round(origin.y + foe.y - head - BUBBLE.tail - BUBBLE.height),
		};
		let spots = STEPS.map(({ x, y }) => ({
			x: Math.min(screen.right - BUBBLE.width, Math.max(screen.left, from.x + x)),
			y: Math.max(screen.top, from.y + y),
		}));
		let clear = spots.filter((spot) => !panels.some((panel) => touches(spot, panel)));
		let free = clear.find((spot) =>
			placed.every(
				({ x, y }) =>
					!touches(spot, { left: x, top: y, right: x + BUBBLE.width, bottom: y + BUBBLE.height }),
			),
		);
		let spot = free ?? clear[0] ?? spots[0]!;
		let tail = Math.min(spot.x + BUBBLE.width - 3, Math.max(spot.x + 2, Math.floor(middle)));
		placed.push({ ...spot, foe, tail });
	}
	return placed;
}
