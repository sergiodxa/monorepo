/**
 * The mandrake: a tuft of leaves until somebody comes near. Then it climbs out of the earth, swells and screams,
 * and the whole room comes running, those that were hiding included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** What the scream does to the others in the room: the seconds they are roused for. */
export const SCREAM = { rouses: 4 } as const;

/** The mandrake. */
export const MANDRAKE = defineMonster({
	species: {
		role: "caller",
		stratum: "forest",
		manner: "approach",
		speed: 46,
		sight: 124,
		power: 1.2,
		protection: 0.3,
		life: 1,
		patience: { base: 0.4, each: 0.5 },
		grace: 4,
		hides: true,
		moves: [
			{
				id: "mandrake-scream",
				kind: "slam",
				mark: "slam",
				at: "self",
				windup: 0.9,
				rest: 1.6,
				cost: 46,
				range: { from: 0, to: 40 },
				radius: 46,
				effects: { slow: 1.2 },
			},
		],
	},
	nature: { weak: "fire", resists: ["earth", "darkness"] },
	spoils: { part: "ear" },
	named: "crawlers",
	avoids: ["shadow", "call"],
});
