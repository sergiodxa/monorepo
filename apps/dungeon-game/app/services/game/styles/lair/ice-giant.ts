/**
 * The Ice Giant: slow and larger than anybody else down there. It stomps on whoever comes close, and throws blocks
 * of ice at whoever stays away, which remain where they land and serve as cover until they melt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The giant, as every list of species reads it. */
export const ICE_GIANT = defineMonster({
	species: {
		role: "armored",
		stratum: "frozen",
		manner: "approach",
		speed: 25,
		sight: 130,
		power: 2.2,
		protection: 2.1,
		life: 1,
		shield: 1.4,
		turn: { shielded: 0.95, bare: 0.4 },
		patience: { base: 0.4, each: 0.2 },
		moves: [
			{
				id: "giant-stomp",
				kind: "slam",
				mark: "ice",
				at: "self",
				windup: 0.85,
				rest: 1.3,
				cost: 38,
				range: { from: 0, to: 36 },
				radius: 38,
				effects: { slow: 1 },
			},
			{
				id: "giant-block",
				kind: "throw",
				windup: 0.85,
				rest: 1.2,
				cost: 34,
				range: { from: 56, to: 170 },
				flies: 0.85,
				height: 38,
				radius: 20,
				power: 0.8,
				cooldown: 3.5,
			},
		],
	},
	nature: { weak: "fire", resists: ["ice", "slash"] },
	spoils: { part: "bone", arms: [{ type: "weapon", weapon: "hammer" }] },
	named: "stones",
	missions: ["giant", "omen", "anvil", "champion"],
});

/** The blocks it leaves: how many of each giant stand at once, and the seconds each one lasts. */
export const BLOCKS = { most: 2, lasts: 14 } as const;
