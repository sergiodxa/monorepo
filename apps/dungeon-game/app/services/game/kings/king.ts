/**
 * What makes a king, as one record in a file of its own: how it fights, whom it calls, the floors it can
 * take and what it does with those who fall. The rest of the game reads it from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Coil } from "../foes/coil";
import type { Species } from "../foes/species";
import type { FoeSpecies } from "../types";
import type { Nature } from "../weaknesses";
import type { StratumId, StyleId } from "../world/types";

/** The floors a king can rule: those of some strata, of some styles, or any. The Abyss takes every king. */
export interface Realm {
	strata?: ReadonlyArray<StratumId>;
	styles?: ReadonlyArray<StyleId>;
}

/** What a king is. */
export interface King {
	/** How it moves and fights, in the numbers of floor 1; its life is that of its bar. */
	species: Species;
	/** What it is weak to and what it resists. */
	nature: Nature;
	/** Whom it calls, as many times each as it is likely; nobody for one that brings others in a way of its own. */
	court: ReadonlyArray<FoeSpecies>;
	/** How many wait with it before it calls anybody, for one with another number than the rest. */
	waits?: number;
	realm: Realm;
	/** Whether it runs from the character once nobody is left with it. */
	flees?: boolean;
	/** Whether its call raises the ones that fell, where they fell. */
	raises?: boolean;
	/** Whether it never touches the ground, so nothing on the floor reaches it. */
	flies?: boolean;
	/** Whether the cold around it slows whoever stands near. */
	chills?: boolean;
	/** The coil it holds whoever it catches in. */
	coils?: Coil;
}

/** What the attacks of every king share: it sees whoever comes in, and never waits long. */
export const REIGN = {
	role: "king",
	sight: 150,
	patience: { base: 0.45, each: 0 },
} as const satisfies Partial<Species>;

/** What every call shares: a warning long enough to reach the king, and a rest after it that leaves it open. */
export const HORN = {
	kind: "call",
	windup: 0.9,
	time: 0.8,
	rest: 2.4,
	cost: 0,
	range: { from: 0, to: 700 },
	blind: true,
} as const;
