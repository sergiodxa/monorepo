/**
 * The Marsh Witch: she has burstcaps sprout around her, gives a wound back to the others with what she stirs in her
 * cauldron, and throws a ladle of it at whoever comes for her, always backing away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** How far her brew reaches, and the wounds it closes. */
export const BREW = { reach: 96, heals: 1 } as const;

/** The Marsh Witch. */
export const MARSH_WITCH = defineMonster({
	species: {
		role: "caller",
		stratum: "forest",
		manner: "distance",
		speed: 50,
		sight: 144,
		power: 1.1,
		protection: 0.4,
		life: 1,
		patience: { base: 0.4, each: 0.3 },
		keeps: { near: 88, far: 134 },
		backs: true,
		moves: [
			{
				id: "witch-sprout",
				kind: "call",
				windup: 0.7,
				rest: 1,
				cost: 36,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.6,
				brings: ["burst-cap", "burst-cap"],
				most: 2,
				crowd: 5,
				cooldown: 9,
			},
			{
				id: "witch-brew",
				kind: "call",
				windup: 0.9,
				rest: 1,
				cost: 34,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.7,
				mends: 0.3,
				cooldown: 7,
				when: "together",
			},
			{
				id: "witch-ladle",
				kind: "throw",
				windup: 0.65,
				rest: 1.3,
				cost: 32,
				range: { from: 0, to: 150 },
				flies: 0.85,
				height: 30,
				radius: 20,
				effects: { poison: 2.5 },
			},
		],
	},
	nature: { weak: "pierce", resists: ["darkness", "wind"] },
	spoils: { part: "bone", arms: [{ type: "weapon", weapon: "staff" }] },
	named: "folk",
	avoids: ["embers", "call", "shadow"],
});
