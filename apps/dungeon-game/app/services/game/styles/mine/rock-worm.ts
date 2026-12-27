/**
 * The Rock Worm: it goes under the floor as a crack that runs after the character, and comes up in the last
 * spot it marked. Its body is soft, so it is worth hitting for as long as it lies out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Rock Worm. */
export const ROCK_WORM = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "approach",
		speed: 26,
		sight: 130,
		power: 1.7,
		protection: 0.5,
		life: 1,
		patience: { base: 0.2, each: 0.35 },
		moves: [
			{
				id: "tunnel",
				kind: "dive",
				mark: "rubble",
				windup: 0.5,
				rest: 1.6,
				cost: 34,
				range: { from: 0, to: 400 },
				blind: true,
				time: 1.8,
				radius: 17,
				travels: 112,
			},
		],
	},
	nature: { weak: "blunt", resists: ["earth", "slash"] },
	spoils: { part: "hide" },
	named: "crawlers",
	missions: ["prey"],
	avoids: ["shadow", "embers", "mirror"],
});
