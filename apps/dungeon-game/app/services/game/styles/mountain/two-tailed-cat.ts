/**
 * The two-tailed cat: a blue flame grows on each of its tails and it throws both, one after the other. When a
 * blow is on its way it jumps aside and leaves a copy of itself behind, which is gone with a single hit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The two-tailed cat. */
export const TWO_TAILED_CAT = defineMonster({
	species: {
		role: "shooter",
		stratum: "frozen",
		manner: "distance",
		speed: 58,
		sight: 160,
		power: 1.2,
		protection: 0.3,
		life: 1,
		keeps: { near: 66, far: 110 },
		patience: { base: 0.55, each: 0.4 },
		moves: [
			{
				id: "tail-flames",
				kind: "shoot",
				shot: "ghost-flame",
				windup: 0.7,
				rest: 1.1,
				cost: 34,
				range: { from: 0, to: 150 },
				speed: 112,
				times: 2,
				gap: 0.32,
				effects: { burn: 1 },
			},
		],
	},
	nature: { weak: "wind", resists: ["fire", "light"] },
	spoils: { part: "ear" },
	named: "beasts",
	missions: ["prey"],
});

/**
 * The copy of a cat: how far the cat jumps away from it, the seconds until it can leave another, the share of its power the flames of a copy have, and the most foes a room may hold.
 */
export const COPY = { jumps: 46, again: 9, power: 0.35, crowd: 6 } as const;
