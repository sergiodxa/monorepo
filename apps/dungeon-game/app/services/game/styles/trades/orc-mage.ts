/**
 * The orc mage: with others near, its chant mends their shields and armor and rouses them. On its own it raises
 * fire under the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The orc mage. */
export const ORC_MAGE = defineMonster({
	species: {
		role: "caller",
		stratum: "forge",
		manner: "distance",
		speed: 38,
		sight: 156,
		power: 1.6,
		protection: 0.8,
		life: 1,
		patience: { base: 0.4, each: 0.3 },
		keeps: { near: 78, far: 124 },
		moves: [
			{
				id: "war-chant",
				kind: "call",
				windup: 0.7,
				rest: 1,
				cost: 30,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.7,
				mends: 0.35,
				rouses: 3.5,
				cooldown: 8,
				when: "together",
			},
			{
				id: "coal-pillars",
				kind: "slam",
				mark: "burst",
				at: "hero",
				shape: "chase",
				windup: 0.85,
				rest: 1.3,
				cost: 34,
				range: { from: 0, to: 156 },
				radius: 17,
				count: 2,
				gap: 0.5,
				power: 0.8,
				effects: { burn: 1.2 },
			},
		],
	},
	nature: { weak: "slash", resists: ["fire", "earth"] },
	spoils: { part: "fang", arms: [{ type: "weapon", weapon: "staff" }] },
	named: "folk",
	roams: "anywhere",
});
