/**
 * The Wyvern: it flies over whoever it goes for with its claws out, and its tail stings whoever is behind it once it has
 * passed. Its mouth does nothing, so ahead of it is the place to be.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wyvern, as every list of species reads it. */
export const WYVERN = defineMonster({
	species: {
		role: "rusher",
		stratum: "forest",
		manner: "approach",
		speed: 54,
		sight: 160,
		power: 1.7,
		protection: 0.9,
		life: 1.8,
		grace: 8,
		patience: { base: 0.4, each: 0.4 },
		moves: [
			{
				id: "wyvern-pass",
				kind: "run",
				windup: 0.65,
				rest: 1.3,
				cost: 32,
				range: { from: 0, to: 120 },
				time: 0.55,
				speed: 235,
				touch: 13,
				power: 0.8,
			},
			{
				id: "wyvern-sting",
				kind: "slam",
				mark: "venom",
				at: "hero",
				windup: 0.6,
				rest: 1.4,
				cost: 20,
				range: { from: 0, to: 70 },
				radius: 15,
				effects: { poison: 3.5 },
				follow: true,
			},
		],
	},
	nature: { weak: "pierce", resists: ["wind", "earth"] },
	spoils: { part: "wing" },
	named: "beasts",
	flies: true,
	roams: "abyss",
});

/** How far behind it its tail reaches, in pixels. */
export const STING = { reach: 62 } as const;
