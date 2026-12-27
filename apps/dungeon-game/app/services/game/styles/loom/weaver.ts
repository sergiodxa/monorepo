/**
 * The Weaver: with four arms and a mask of eyes, she wraps the others in silk that stops every blow until it is
 * cut, and throws thread at the feet of whoever comes for her.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Weaver. */
export const WEAVER = defineMonster({
	species: {
		role: "caller",
		stratum: "forest",
		manner: "distance",
		speed: 46,
		sight: 144,
		power: 1.2,
		protection: 0.6,
		life: 1,
		patience: { base: 0.4, each: 0.3 },
		keeps: { near: 84, far: 130 },
		backs: true,
		moves: [
			{
				id: "weaver-cocoon",
				kind: "call",
				windup: 0.8,
				rest: 0.9,
				cost: 32,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.6,
				mends: 0.25,
				cooldown: 5.5,
				when: "together",
			},
			{
				id: "weaver-thread",
				kind: "shoot",
				shot: "web",
				windup: 0.6,
				rest: 1.2,
				cost: 30,
				range: { from: 0, to: 160 },
				speed: 150,
				effects: { slow: 1.8 },
			},
		],
	},
	nature: { weak: "fire", resists: ["darkness", "pierce"] },
	spoils: { part: "hide", arms: [{ type: "weapon", weapon: "staff" }] },
	named: "folk",
	avoids: ["call", "shadow", "ward"],
});
