/**
 * The numbers the lords of the elements share: where each sanctuary is, how long a lord stays away from its own, and
 * what it leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BarLimits } from "../kings/reign";
import type { SpellElement } from "../magic/spells";
import type { StyleId } from "../world/types";

import { between } from "../foes/depth";

import type { LordSpecies } from "./kinds";

/** The element of each lord and the style of the floors that have its sanctuary, on one of the three. */
export const SANCTUARIES = {
	ifrit: { element: "fire", style: "rivers" },
	gnome: { element: "earth", style: "mine" },
	sylph: { element: "wind", style: "aerie" },
	undine: { element: "water", style: "swamp" },
	jokul: { element: "ice", style: "crypt" },
	raiju: { element: "lightning", style: "mountain" },
	erebus: { element: "darkness", style: "castle" },
	lucero: { element: "light", style: "temple" },
} as const satisfies Record<LordSpecies, { element: SpellElement; style: StyleId }>;

/** The days a sanctuary stays empty once its lord falls. */
export const RETURNS = 7;

/** The seconds a lord takes to come out of its circle, and the ones it stands before its first move. */
export const APPEARS = { time: 1.5, stands: 0.6 } as const;

/** What a lord leaves besides a large crystal: a new piece of this rarity or better, and its gems. */
export const OFFERING = { luck: 1.8, least: "rare", gems: 1 } as const;

/** The gems it leaves in the place of its grimoire when the character has nothing to learn from it. */
export const KNOWN = { gems: 1 } as const;

/** The middle of the circle on the floor of a sanctuary, where its lord comes out, in pixels. */
export const CIRCLE = { x: 160, y: 112 } as const;

/**
 * How far to each side of its lord a called elemental comes, so the lord stays in view, the rows tried there, and how
 * far from the character it stays, in pixels.
 */
export const BESIDE = { across: 68, clear: 34, rows: [6, -18, 30, -36] } as const;

/** What changes in a lord between two floors: what multiplies its power, and what its bar loses at most. */
export const BY_DEPTH = {
	floors: { from: 5, to: 20 },
	might: { first: 0.9, last: 3 },
	most: { first: 0.14, last: 0.045 },
	ailing: { first: 0.05, last: 0.02 },
} as const;

/** What a lord weighs on a floor, which grows as the weapons and the armor of a character do. */
export function powerAt(floor: number): BarLimits & { might: number } {
	let { ailing, floors, might, most } = BY_DEPTH;
	return {
		ailing: between(floors, ailing, floor),
		might: between(floors, might, floor),
		most: between(floors, most, floor),
	};
}
