/**
 * The Chimera: a lion, a goat and a snake that share a body and take turns. The head that is bright is the one that
 * attacks next, each in its own way, and another one leads after every attack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The attack of each head, in the order they take turns: the lion, the goat and the snake. */
export const HEADS = ["chimera-pounce", "chimera-flame", "chimera-spit"] as const;

/** The chimera, as every list of species reads it. */
export const CHIMERA = defineMonster({
	species: {
		role: "rusher",
		stratum: "forge",
		manner: "approach",
		speed: 44,
		sight: 170,
		power: 1.8,
		protection: 1.2,
		life: 2.5,
		grace: 9,
		patience: { base: 0.4, each: 0.3 },
		moves: [
			{
				id: HEADS[0],
				kind: "run",
				windup: 0.6,
				rest: 1.1,
				cost: 30,
				range: { from: 0, to: 90 },
				time: 0.42,
				speed: 220,
				touch: 15,
				effects: { push: 1 },
			},
			{
				id: HEADS[1],
				kind: "slam",
				mark: "fire",
				at: "self",
				shape: "line",
				windup: 0.85,
				rest: 1.3,
				cost: 34,
				range: { from: 0, to: 110 },
				radius: 12,
				widens: 3,
				count: 4,
				gap: 0.09,
				apart: 22,
				lasts: 1,
				power: 0.8,
				effects: { burn: 0.8 },
			},
			{
				id: HEADS[2],
				kind: "shoot",
				shot: "venom",
				windup: 0.7,
				rest: 1.1,
				cost: 28,
				range: { from: 0, to: 180 },
				speed: 140,
				count: 3,
				spread: 0.32,
				power: 0.65,
				effects: { poison: 2 },
			},
		],
	},
	nature: { weak: "water", resists: ["fire", "darkness"] },
	spoils: { part: "fang" },
	named: "beasts",
	roams: "abyss",
});
