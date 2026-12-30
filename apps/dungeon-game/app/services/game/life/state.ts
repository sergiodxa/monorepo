/**
 * What a foe is doing before it knows the character is there, and the two sides of a hunt. All of it ends the moment
 * it notices them, which leaves it fighting as any other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../types";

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
	/** Whether it has just won a hunt, which leaves it out of breath. */
	isWinded?: boolean;
}

/** What a hunter does now: it goes after its food, gathers itself, leaps and catches its breath. */
export type HuntStep = "chase" | "signal" | "leap" | "rest";

/** One side of a hunt. */
export type Hunt =
	| {
			role: "hunter";
			/** Every one it means to eat, of which some may already be gone. */
			food: ReadonlyArray<Foe>;
			step: HuntStep;
			/** Seconds of the step, and of the whole hunt. */
			time: number;
			total: number;
			/** The way it leaps, and whether this leap has already landed. */
			way: Vector;
			hasLanded: boolean;
	  }
	| {
			role: "food";
			hunter: Foe;
			/** Bites it still takes. */
			left: number;
			/** Seconds it has been running. */
			tired: number;
			/** Seconds it is still thrown back by the last one, and the way. */
			thrown: number;
			way: Vector;
	  };
