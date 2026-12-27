/**
 * The Muki, the little miner of the Andes: it keeps away and lobs charges with the fuse lit, which lie where the
 * character stood before they burst. Hitting one sends it back to him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Muki. */
export const MUKI = defineMonster({
	species: {
		role: "shooter",
		stratum: "caves",
		manner: "distance",
		speed: 54,
		sight: 150,
		power: 1.5,
		protection: 0.6,
		life: 1,
		patience: { base: 0.35, each: 0.4 },
		keeps: { near: 82, far: 128 },
		moves: [
			{
				id: "powder",
				kind: "throw",
				windup: 0.65,
				rest: 1.3,
				cost: 32,
				range: { from: 0, to: 160 },
				flies: 0.7,
				fuse: 0.75,
				height: 34,
				radius: 27,
			},
		],
	},
	nature: { weak: "slash", resists: ["earth", "fire"] },
	spoils: { part: "ear", arms: [{ type: "weapon", weapon: "hammer" }] },
	named: "folk",
	avoids: ["embers"],
});
