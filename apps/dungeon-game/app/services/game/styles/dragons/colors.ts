/**
 * The five colors of the dragons and what each one breathes. A dragon and a whelp of a color share its breath, which
 * leaves the same thing on the floor in two sizes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SlamMove } from "../../foes/moves";
import type { Nature } from "../../weaknesses";

/** The colors, in the order they are told. */
export const DRAGON_COLORS = ["red", "blue", "white", "black", "green"] as const;

/** One of the colors of the dragons. */
export type DragonColor = (typeof DRAGON_COLORS)[number];

/** What a breath is besides its size: the marks it lands, one after another, and what they do and leave. */
export type Breath = Pick<
	SlamMove,
	| "apart"
	| "count"
	| "effects"
	| "gap"
	| "lasts"
	| "leaves"
	| "mark"
	| "power"
	| "radius"
	| "widens"
>;

/** What a color is: its breath, what hurts it, and the life of a grown one, less for the ones an edge hurts little. */
export interface Coat {
	breath: Breath & Required<Pick<Breath, "apart" | "count" | "radius" | "widens">>;
	nature: Nature;
	life: number;
}

/** The coats by color. */
export const COATS: Readonly<Record<DragonColor, Coat>> = {
	/** A cone of fire that goes on burning on the floor for a moment. */
	red: {
		breath: {
			mark: "fire",
			count: 5,
			gap: 0.08,
			radius: 13,
			widens: 4,
			apart: 23,
			lasts: 1.6,
			effects: { burn: 1.2 },
		},
		nature: { weak: "ice", resists: ["fire", "slash"] },
		life: 12,
	},
	/** A long and narrow jet of water that pushes, and leaves puddles that lightning runs through. */
	blue: {
		breath: {
			mark: "wave",
			count: 9,
			gap: 0.05,
			radius: 15,
			widens: 0,
			apart: 20,
			effects: { drag: -60, soak: 3 },
			leaves: { kind: "puddle", lasts: 8 },
		},
		nature: { weak: "lightning", resists: ["water", "blunt"] },
		life: 18,
	},
	/** A cold wind that slows, and leaves the floor so frozen that a roll goes farther than it should. */
	white: {
		breath: {
			mark: "ice",
			count: 5,
			gap: 0.1,
			radius: 13,
			widens: 5,
			apart: 23,
			power: 0.85,
			effects: { slow: 1.6 },
			leaves: { kind: "frost", lasts: 8 },
		},
		nature: { weak: "fire", resists: ["ice", "pierce"] },
		life: 18,
	},
	/** A cloud of shadow that lets little light through for as long as it hangs there. */
	black: {
		breath: {
			mark: "shade",
			count: 4,
			gap: 0.12,
			radius: 19,
			widens: 5,
			apart: 26,
			power: 0.9,
			leaves: { kind: "shade", lasts: 8 },
		},
		nature: { weak: "light", resists: ["darkness", "slash"] },
		life: 15,
	},
	/** A cloud of spores that poisons, and has sprouts come out of the floor that grab the feet. */
	green: {
		breath: {
			mark: "venom",
			count: 4,
			gap: 0.12,
			radius: 17,
			widens: 5,
			apart: 25,
			power: 0.75,
			effects: { poison: 3 },
			leaves: { kind: "sprouts", lasts: 7 },
		},
		nature: { weak: "slash", resists: ["earth", "water"] },
		life: 18,
	},
};
