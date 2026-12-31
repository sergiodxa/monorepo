/**
 * What shows on a figure how it is: on fire, poisoned, slowed, soaked or stunned. Each mark leaves the figure in
 * sight and comes in the width of a person and in the one of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MarkAnimation } from "./marks/mark";

import { burning } from "./marks/burning";
import { poisoned } from "./marks/poisoned";
import { slowed } from "./marks/slowed";
import { soaked } from "./marks/soaked";
import { stunned } from "./marks/stunned";

/** The states a mark shows. */
export type StateMark = "burning" | "poisoned" | "slowed" | "soaked" | "stunned";

/** The marks for a figure of a width: 16 is a person. */
function marksOf(width: number): Readonly<Record<StateMark, MarkAnimation>> {
	return {
		burning: burning(width),
		poisoned: poisoned(width),
		slowed: slowed(width),
		soaked: soaked(width),
		stunned: stunned(width),
	};
}

/** The marks for a person and for most creatures. */
export const STATE_MARKS = marksOf(16);

/** The marks for a boss. */
export const BOSS_MARKS = marksOf(40);

/** What a figure's colors turn into while a state lasts: a flat color laid over it with this strength. */
export const STATE_TINTS: Readonly<Record<StateMark, { color: string; strength: number }>> = {
	burning: { color: "#f47c2c", strength: 0.15 },
	poisoned: { color: "#78c040", strength: 0.21 },
	slowed: { color: "#70ccf4", strength: 0.27 },
	soaked: { color: "#2c7cd8", strength: 0.24 },
	stunned: { color: "#fff078", strength: 0.09 },
};

/** What the colors of a foe turn into while it is made of stone. */
export const STONE_TINT = { color: "#aca8b0", strength: 0.72 } as const;

/** What the colors of a foe turn into for as long as it fights for the character. */
export const RAISED_TINT = { color: "#38d8b0", strength: 0.3 } as const;
