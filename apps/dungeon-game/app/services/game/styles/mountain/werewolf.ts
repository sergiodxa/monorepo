/**
 * The werewolf: a wolf that walks on two legs and claws twice in a row. Badly hurt it howls, goes wild, and from then on
 * it runs faster and pounces from afar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The werewolf. */
export const WEREWOLF = defineMonster({
	species: {
		role: "rusher",
		stratum: "frozen",
		manner: "approach",
		speed: 66,
		sight: 150,
		power: 1.4,
		protection: 0.7,
		life: 2,
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "werewolf-claw",
				kind: "sweep",
				windup: 0.45,
				rest: 0.95,
				cost: 24,
				range: { from: 0, to: 44 },
				reach: 30,
				arc: 1.05,
				time: 0.2,
				step: 120,
				next: "werewolf-claw-again",
			},
			{
				id: "werewolf-claw-again",
				kind: "sweep",
				windup: 0.36,
				rest: 1.15,
				cost: 22,
				range: { from: 0, to: 56 },
				reach: 30,
				arc: 1.05,
				time: 0.2,
				step: 130,
				follow: true,
			},
			{
				id: "werewolf-pounce",
				kind: "run",
				windup: 0.5,
				rest: 1.05,
				cost: 32,
				range: { from: 44, to: 130 },
				time: 0.5,
				speed: 250,
				cooldown: 2.5,
			},
			{
				id: "werewolf-howl",
				kind: "call",
				windup: 0.5,
				rest: 0.5,
				cost: 0,
				range: { from: 0, to: 0 },
				time: 0.8,
				rouses: 4,
				follow: true,
			},
		],
	},
	nature: { weak: "pierce", resists: ["darkness", "slash"] },
	spoils: { part: "fang" },
	named: "beasts",
	missions: ["prey", "upright", "champion", "reaping"],
});

/** The wild side of a werewolf: the share of its life it wakes under, and how much faster it runs then. */
export const WILD = { under: 0.5, faster: 1.3 } as const;
