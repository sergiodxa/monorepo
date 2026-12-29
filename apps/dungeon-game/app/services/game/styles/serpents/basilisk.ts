/**
 * The Basilisk: a heavy lizard with a crest. Its gaze is as long as a room and no wider than a corridor, and turns to stone
 * only whoever is looking at it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Basilisk. */
export const BASILISK = defineMonster({
	species: {
		role: "shooter",
		stratum: "ruins",
		manner: "distance",
		speed: 30,
		sight: 160,
		power: 1.9,
		protection: 1.7,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		keeps: { near: 58, far: 120 },
		moves: [
			{
				id: "basilisk-gaze",
				kind: "sweep",
				windup: 1,
				rest: 1.2,
				cost: 32,
				range: { from: 0, to: 158 },
				reach: 172,
				arc: 0.2,
				time: 0.35,
			},
		],
	},
	nature: { weak: "light", resists: ["earth", "darkness"] },
	spoils: { part: "hide" },
	named: "crawlers",
	avoids: ["shadow"],
});
