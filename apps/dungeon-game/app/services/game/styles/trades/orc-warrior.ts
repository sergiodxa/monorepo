/**
 * The orc warrior: no shield and a cleaver for two hands. It swings once across and once down, and the second one leaves it
 * bent over the blade.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The orc warrior. */
export const ORC_WARRIOR = defineMonster({
	species: {
		role: "rusher",
		stratum: "forge",
		manner: "approach",
		speed: 46,
		sight: 130,
		power: 2,
		protection: 1.5,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		moves: [
			{
				id: "cleaver-cut",
				kind: "sweep",
				windup: 0.6,
				rest: 1,
				cost: 26,
				range: { from: 0, to: 56 },
				reach: 38,
				arc: 1.3,
				time: 0.22,
				step: 130,
				power: 0.8,
				next: "cleaver-drop",
			},
			{
				id: "cleaver-drop",
				kind: "sweep",
				windup: 0.5,
				rest: 1.5,
				cost: 26,
				range: { from: 0, to: 60 },
				reach: 40,
				arc: 0.6,
				time: 0.2,
				step: 110,
				follow: true,
				effects: { stun: 0.4 },
			},
		],
	},
	nature: { weak: "lightning", resists: ["blunt", "fire"] },
	spoils: { part: "fang", arms: [{ type: "weapon", weapon: "heavy-sword" }] },
	named: "folk",
	roams: "anywhere",
	missions: ["upright", "champion"],
});
