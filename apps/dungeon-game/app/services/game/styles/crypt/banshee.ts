/**
 * The Banshee: she keeps away and screams. The scream grows around her in a ring that hurts where it passes, wakes
 * who still sleeps and lends the others its fury; any wound cuts it short.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The banshee, as every list of species reads her. */
export const BANSHEE = defineMonster({
	species: {
		role: "caller",
		stratum: "frozen",
		manner: "distance",
		speed: 42,
		sight: 150,
		power: 1.3,
		protection: 0.6,
		life: 1,
		patience: { base: 0.6, each: 0.5 },
		keeps: { near: 58, far: 84 },
		moves: [
			{
				id: "banshee-scream",
				kind: "sweep",
				windup: 0.8,
				rest: 1.5,
				cost: 42,
				range: { from: 0, to: 88 },
				reach: 100,
				arc: Math.PI,
				time: 1.1,
				effects: { slow: 1.2 },
			},
		],
	},
	nature: { weak: "light", resists: ["darkness", "wind"] },
	spoils: { arms: [{ type: "accessory", shape: "amulet" }] },
	named: "spirits",
	isUndead: true,
});

/** The scream: how thick its ring is in pixels, and the seconds the others stay furious once it passes them. */
export const SCREAM = { thick: 9, rouses: 3.5 } as const;
