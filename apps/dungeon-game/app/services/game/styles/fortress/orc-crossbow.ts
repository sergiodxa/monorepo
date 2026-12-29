/**
 * The Orc with a crossbow: it kneels to wind a string as thick as a rope, and lets go one heavy bolt that throws whoever it
 * hits backward. Then it has to load the next one, out in the open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The orc with a crossbow. */
export const ORC_CROSSBOW = defineMonster({
	species: {
		role: "shooter",
		stratum: "forge",
		manner: "distance",
		speed: 36,
		sight: 176,
		power: 1.9,
		protection: 1,
		life: 1,
		patience: { base: 0.3, each: 0.4 },
		keeps: { near: 74, far: 132 },
		moves: [
			{
				id: "heavy-bolt",
				kind: "shoot",
				shot: "nail",
				shows: true,
				windup: 0.9,
				rest: 2.2,
				cost: 40,
				range: { from: 0, to: 176 },
				speed: 225,
				effects: { drag: -46, push: 1 },
			},
		],
	},
	nature: { weak: "slash", resists: ["fire", "wind"] },
	spoils: { part: "fang", arms: [{ type: "weapon", weapon: "bow" }] },
	named: "folk",
	missions: ["upright"],
});
