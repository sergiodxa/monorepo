/**
 * The cracks of the Rivers of Lava: where they open in a room, and which one swells or spits at each moment.
 * The clock of the room moves them, one after another, so a player who watches knows the next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The jets: the seconds between two of the same crack, how long the first takes, how long a crack swells before it
 * spits and spits for, how far it reaches in pixels, what it does, and how many a room has and how far apart.
 */
export const JET = {
	every: 6,
	first: 2.4,
	warning: 1.4,
	lasts: 0.7,
	radius: 15,
	power: 1.6,
	burn: 1.5,
	least: 3,
	most: 5,
	apart: 50,
} as const;

/** The cracks of a room, in the order they spit. */
export interface Cracks {
	at: ReadonlyArray<Vector>;
}

/** What a crack is doing: quiet, about to spit, or spitting. */
export type CrackState =
	| { kind: "quiet" }
	/** How much of the warning, or of the jet, is over, from 0 to 1. */
	| { kind: "swelling"; share: number }
	| { kind: "spitting"; share: number; pass: number };

/** Opens some cracks in the free floor of a room, or none where fewer than the least fit. */
export function layCracks({ free }: Laying, random: SeededRandom): Cracks | null {
	let places = free.flatMap((row, y) =>
		Array.from(row).flatMap((tile, x): Vector[] =>
			tile === "." ? [{ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }] : [],
		),
	);
	let most = random.int(JET.least, JET.most);
	let at: Vector[] = [];
	while (at.length < most && places.length > 0) {
		let next = random.pick(places);
		at.push(next);
		places = places.filter(({ x, y }) => Math.hypot(x - next.x, y - next.y) >= JET.apart);
	}
	return at.length < JET.least ? null : { at };
}

/** What one of the cracks is doing some seconds after the character came into the room. */
export function crackAt({ at }: Cracks, index: number, time: number): CrackState {
	let begins = JET.first + (index * JET.every) / at.length;
	let pass = Math.floor((time - begins + JET.warning) / JET.every);
	if (pass < 0) return { kind: "quiet" };
	let since = time - begins - pass * JET.every;
	if (since < 0) return { kind: "swelling", share: 1 + since / JET.warning };
	if (since < JET.lasts) return { kind: "spitting", share: since / JET.lasts, pass };
	return { kind: "quiet" };
}
