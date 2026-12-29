/**
 * The wild elemental of air: while it hovers, arrows bend around it. To strike it has to breathe in, which draws whoever is
 * near and leaves it open to any shot, and then it blows everything away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wild elemental of air. */
export const WILD_AIR = defineMonster({
	species: {
		role: "rusher",
		stratum: "forest",
		manner: "approach",
		speed: 50,
		sight: 135,
		power: 1.4,
		protection: 0.5,
		life: 1,
		patience: { base: 0.5, each: 0.4 },
		moves: [
			{
				id: "gale",
				kind: "sweep",
				windup: 0.85,
				rest: 1.5,
				cost: 38,
				range: { from: 0, to: 64 },
				reach: 40,
				arc: Math.PI,
				time: 0.3,
				effects: { drag: -46 },
			},
			{
				id: "gust",
				kind: "shoot",
				shot: "wind",
				windup: 0.6,
				rest: 1.2,
				cost: 30,
				range: { from: 64, to: 150 },
				speed: 165,
				count: 3,
				spread: 0.32,
				power: 0.85,
				effects: { drag: -24 },
			},
		],
	},
	nature: { weak: "earth", resists: ["wind", "pierce"] },
	spoils: { part: "ear" },
	named: "spirits",
	roams: "anywhere",
	flies: true,
});

/**
 * Its wind: how near it a shot of the character turns aside and by how much, in radians, and how far it draws them from as
 * it breathes in and how fast, in pixels.
 */
export const DRAFT = { turns: 30, aside: 1.35, reach: 74, pulls: 42 } as const;
