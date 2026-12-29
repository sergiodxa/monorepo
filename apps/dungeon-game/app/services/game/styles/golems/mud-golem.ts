/**
 * The Mud Golem: a heap of wet earth that got up. Its blows leave the character slow. Water makes it softer, and fire bakes it
 * hard until a blunt blow cracks it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Mud Golem. */
export const MUD_GOLEM = defineMonster({
	species: {
		role: "rusher",
		stratum: "forest",
		manner: "approach",
		speed: 28,
		sight: 120,
		power: 1.6,
		protection: 1.2,
		life: 1,
		patience: { base: 0.45, each: 0.4 },
		moves: [
			{
				id: "mud-slap",
				kind: "sweep",
				windup: 0.65,
				rest: 1.3,
				cost: 32,
				range: { from: 0, to: 40 },
				reach: 38,
				arc: 1.1,
				time: 0.24,
				step: 36,
				effects: { slow: 1.4 },
			},
			{
				id: "mud-clod",
				kind: "shoot",
				shot: "stone",
				windup: 0.75,
				rest: 1.2,
				cost: 30,
				range: { from: 64, to: 150 },
				speed: 135,
				power: 0.7,
				cooldown: 3,
				effects: { slow: 1.8 },
			},
		],
	},
	nature: { weak: "water", resists: ["fire", "pierce"] },
	spoils: { part: "bone" },
	named: "stones",
	roams: "anywhere",
	missions: ["upright", "giant", "champion"],
});

/**
 * What water and fire do to its mud: the seconds each lasts, what a blow is multiplied by meanwhile, how fast it goes, and
 * for the baked one what a blunt blow is worth and how much harder it hits.
 */
export const MUD = {
	soft: { lasts: 6, takes: 1.4, haste: 0.7 },
	baked: { lasts: 9, takes: 0.6, haste: 0.8, blunt: 1.5, harder: 1.25 },
} as const;
