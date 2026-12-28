/**
 * The skeleton mage: it sends some of its own bones to circle around another foe, where they stop the next blow
 * whole. Alone, it calls the cold up from the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The skeleton mage. */
export const SKELETON_MAGE = defineMonster({
	species: {
		role: "caller",
		stratum: "caves",
		manner: "distance",
		speed: 46,
		sight: 144,
		power: 1.15,
		protection: 0.4,
		life: 1,
		patience: { base: 0.4, each: 0.3 },
		keeps: { near: 80, far: 122 },
		moves: [
			{
				id: "bone-shield",
				kind: "call",
				windup: 0.7,
				rest: 0.9,
				cost: 30,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.6,
				mends: 0.05,
				cooldown: 6,
				when: "together",
			},
			{
				id: "grave-cold",
				kind: "slam",
				mark: "ice",
				at: "hero",
				windup: 0.85,
				rest: 1.2,
				cost: 34,
				range: { from: 0, to: 144 },
				radius: 19,
				effects: { slow: 1.6 },
			},
		],
	},
	nature: { weak: "blunt", resists: ["ice", "darkness"] },
	spoils: { part: "bone", arms: [{ type: "weapon", weapon: "staff" }] },
	named: "bones",
});
