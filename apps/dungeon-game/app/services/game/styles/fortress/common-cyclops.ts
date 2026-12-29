/**
 * The one-eyed smith of the fortress: it tears a slab out of the floor and throws it from afar, and stomps whoever comes near.
 * Its only eye is wide open while it aims, so a blow from the front leaves it blind for a while.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** What a blow to the eye does: the seconds it lies open, the ones it gropes around for, and how much from the front it has to come. */
export const BLINDED = { open: 1, lasts: 3.4, front: 0.35 } as const;

/** The common cyclops. */
export const COMMON_CYCLOPS = defineMonster({
	species: {
		role: "shooter",
		stratum: "forge",
		manner: "distance",
		speed: 28,
		sight: 160,
		power: 2.1,
		protection: 1.7,
		life: 1,
		patience: { base: 0.35, each: 0.35 },
		keeps: { near: 58, far: 124 },
		moves: [
			{
				id: "torn-stone",
				kind: "throw",
				windup: 0.95,
				rest: 1.4,
				cost: 36,
				range: { from: 36, to: 168 },
				flies: 0.85,
				height: 38,
				radius: 20,
				power: 0.85,
				cooldown: 2.6,
			},
			{
				id: "smith-stomp",
				kind: "slam",
				mark: "rubble",
				at: "self",
				windup: 0.8,
				rest: 1.2,
				cost: 32,
				range: { from: 0, to: 34 },
				radius: 35,
				effects: { push: 0.8 },
			},
		],
	},
	nature: { weak: "pierce", resists: ["earth", "lightning"] },
	spoils: { part: "hide" },
	named: "folk",
	missions: ["giant", "omen", "champion", "upright"],
	avoids: ["shadow", "embers", "mirror"],
});
