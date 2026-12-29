/**
 * A grown dragon of any color: the breath of its color, a tail for whoever is close to it, and wings that take it up to
 * come down on somebody. It is as large as a boss and as hard to stop, and rests long after each breath.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import { defineMonster } from "../monster";

import type { DragonColor } from "./colors";

import { COATS } from "./colors";

/** The dragon of a color, as every list of species reads it. */
export function dragonOf(color: DragonColor): Monster {
	let { breath, life, nature } = COATS[color];
	return defineMonster({
		species: {
			role: "rusher",
			stratum: "frozen",
			manner: "approach",
			speed: 30,
			sight: 190,
			power: 2.1,
			protection: 1.8,
			life,
			grace: 20,
			commits: true,
			stands: true,
			patience: { base: 0.5, each: 0.2 },
			moves: [
				{
					...breath,
					id: `${color}-breath`,
					kind: "slam",
					at: "self",
					shape: "line",
					windup: 1.05,
					rest: 1.9,
					cost: 42,
					range: { from: 34, to: 170 },
					cooldown: 3.5,
				},
				{
					id: `${color}-tail`,
					kind: "sweep",
					windup: 0.75,
					rest: 1.2,
					cost: 34,
					range: { from: 0, to: 46 },
					reach: 52,
					arc: 2.5,
					time: 0.35,
					power: 0.85,
					effects: { push: 1 },
				},
				{
					id: `${color}-landing`,
					kind: "dive",
					mark: "slam",
					windup: 0.7,
					rest: 1.5,
					cost: 40,
					range: { from: 70, to: 280 },
					time: 1.6,
					radius: 40,
					blind: true,
					cooldown: 9,
				},
			],
		},
		nature,
		spoils: { part: "fang" },
		named: "beasts",
		roams: "abyss",
	});
}
