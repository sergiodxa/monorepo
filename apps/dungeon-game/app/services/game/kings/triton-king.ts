/**
 * The triton king: it throws a trident that comes back to its hand, and raises waves that push away whoever comes for it.
 * While the trident is away it has nothing left but its tail, which is the time to get close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Its trident, which goes further than that of any other triton. */
const TRIDENT: Move = {
	id: "trident",
	kind: "throw",
	windup: 0.7,
	rest: 1.4,
	cost: 32,
	range: { from: 0, to: 200 },
	flies: 0.9,
	height: 11,
	radius: 14,
	comes: true,
	hands: "full",
};

/** Its tail, all it has while the trident is away. */
const TAIL: Move = {
	id: "tail-slap",
	kind: "sweep",
	windup: 0.55,
	rest: 1.1,
	cost: 22,
	range: { from: 0, to: 40 },
	reach: 38,
	arc: 1.3,
	time: 0.2,
	power: 0.55,
	hands: "empty",
	effects: { push: 0.8 },
};

/** A wave that runs from it to the character and takes along whoever it meets. */
const WAVE: Move = {
	id: "tide-wave",
	kind: "slam",
	mark: "wave",
	at: "self",
	shape: "line",
	windup: 0.85,
	rest: 1.4,
	cost: 34,
	range: { from: 0, to: 150 },
	radius: 19,
	count: 6,
	gap: 0.13,
	apart: 27,
	power: 0.8,
	cooldown: 4,
	effects: { drag: -56 },
};

/** Waves all around it, with room between them. */
const SURGE: Move = {
	id: "surge",
	kind: "slam",
	mark: "wave",
	at: "self",
	shape: "ring",
	windup: 0.9,
	rest: 1.6,
	cost: 36,
	range: { from: 0, to: 110 },
	radius: 18,
	count: 6,
	gap: 0,
	apart: 46,
	power: 0.8,
	cooldown: 6,
	effects: { drag: -56 },
};

/** The triton king. */
export const TRITON_KING: King = {
	species: {
		...REIGN,
		stratum: "ruins",
		power: 1.7,
		protection: 1.2,
		life: 11,
		manner: "court",
		speed: 46,
		moves: [{ ...HORN, id: "conch", brings: ["triton"], cooldown: 12 }, TRIDENT, WAVE, TAIL],
		phases: [
			{
				manner: "court",
				speed: 46,
				moves: [
					{ ...HORN, id: "conch", brings: ["triton", "drowned", "fishman"], cooldown: 12 },
					TRIDENT,
					WAVE,
					TAIL,
				],
			},
			{
				manner: "court",
				speed: 54,
				opens: "conch",
				moves: [
					{
						...HORN,
						id: "conch",
						brings: ["triton", "drowned", "fishman", "triton"],
						cooldown: 12,
					},
					SURGE,
					TRIDENT,
					WAVE,
					TAIL,
				],
			},
		],
	},
	nature: { weak: "lightning", resists: ["water", "darkness"] },
	court: ["triton", "drowned", "fishman"],
	realm: { strata: ["ruins"] },
	waits: 2,
};
