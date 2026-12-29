/**
 * The Ogre: it lifts a whole trunk with both hands and brings it down in front of it. The trunk sticks in the floor, and a
 * ring runs from it along the stone, which has to be rolled through or blocked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ring } from "../../foes/rings";

import { defineMonster } from "../monster";

/** The ring that runs from the trunk: how far, in how many seconds, and the share of the ogre's power it lands with. */
export const TRUNK_RING = {
	kind: "slam",
	radius: 74,
	time: 0.75,
	power: 0.6,
	effects: { push: 0.6 },
} as const satisfies Ring;

/** The ogre. */
export const OGRE = defineMonster({
	species: {
		role: "armored",
		stratum: "forge",
		manner: "approach",
		speed: 28,
		sight: 120,
		power: 1.8,
		protection: 1.7,
		life: 1,
		shield: 0.9,
		turn: { shielded: 0.3, bare: 0.3 },
		patience: { base: 0.35, each: 0.3 },
		moves: [
			{
				id: "trunk-slam",
				kind: "slam",
				mark: "slam",
				at: "self",
				shape: "line",
				apart: 32,
				windup: 0.95,
				rest: 1.8,
				cost: 40,
				range: { from: 0, to: 46 },
				radius: 19,
				effects: { stun: 0.4 },
			},
		],
	},
	nature: { weak: "darkness", resists: ["blunt", "earth"] },
	spoils: { part: "hide" },
	named: "folk",
	missions: ["giant", "omen", "anvil", "champion", "upright"],
	avoids: ["shadow", "embers"],
});
