/**
 * The Bronze Owl: it flies high and keeps the character in the light of its eyes. Whoever fights beside it
 * hits harder and moves faster while the character stands in the light, so it is worth beating first, and it
 * falls easily.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** Its light on the floor: how far it reaches around its middle, how fast it follows, and how long the others stay roused after it, in pixels, pixels each second and seconds. */
export const BEAM = { radius: 21, follows: 50, lingers: 0.6 } as const;

/** The Bronze Owl. */
export const BRONZE_OWL = defineMonster({
	species: {
		role: "caller",
		stratum: "forge",
		manner: "distance",
		speed: 62,
		sight: 165,
		power: 0.9,
		protection: 0.3,
		life: 1,
		patience: { base: 0.4, each: 0.3 },
		keeps: { near: 84, far: 132 },
		moves: [
			{
				id: "owl-beam",
				kind: "call",
				windup: 0.7,
				rest: 1.2,
				cost: 40,
				range: { from: 0, to: 220 },
				time: 4.5,
				rouses: BEAM.lingers,
				cooldown: 10,
				when: "together",
			},
			{
				id: "bronze-quill",
				kind: "shoot",
				shot: "arrow",
				windup: 0.7,
				rest: 1.3,
				cost: 34,
				range: { from: 0, to: 150 },
				speed: 120,
			},
		],
	},
	nature: { weak: "pierce", resists: ["light", "earth"] },
	spoils: { part: "wing" },
	named: "beasts",
	flies: true,
	avoids: ["embers", "ward"],
});
