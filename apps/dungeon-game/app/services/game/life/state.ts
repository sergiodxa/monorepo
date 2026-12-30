/**
 * What a foe is doing before it knows the character is there. All of it ends the moment
 * it notices them, which leaves it fighting as any other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "../types";

/** What a foe that nobody bothers may be doing. A machine that rests is `idling`, since it never sleeps. */
export const PASTIMES = ["asleep", "idling", "eating", "warming", "practicing", "talking"] as const;

/** One of the things a foe may be doing. */
export type Pastime = (typeof PASTIMES)[number];

/** A foe that is busy or asleep. */
export interface Busy {
	doing: Pastime;
	/** Seconds since it began. */
	time: number;
	/** Where its food, its fire or whoever it talks with is, which it looks at. */
	at: Vector | null;
}
