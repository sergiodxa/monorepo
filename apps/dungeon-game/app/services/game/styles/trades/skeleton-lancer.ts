/**
 * The skeleton with a spear: it keeps the length of its shaft away and thrusts in a straight, narrow line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The skeleton with a spear. */
export const SKELETON_LANCER = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "distance",
		speed: 48,
		sight: 132,
		power: 1.5,
		protection: 1.1,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		keeps: { near: 40, far: 60 },
		moves: [
			{
				id: "bone-thrust",
				kind: "sweep",
				windup: 0.6,
				rest: 1.15,
				cost: 32,
				range: { from: 0, to: 74 },
				reach: 62,
				arc: 0.24,
				time: 0.22,
				step: 90,
			},
		],
	},
	nature: { weak: "blunt", resists: ["pierce", "darkness"] },
	spoils: { part: "bone", arms: [{ type: "weapon", weapon: "spear" }] },
	named: "bones",
	missions: ["champion"],
	roams: "anywhere",
});
