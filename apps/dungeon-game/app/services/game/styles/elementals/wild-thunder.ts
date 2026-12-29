/**
 * The wild elemental of thunder: quick and frail. It crosses the room in two leaps, one after another, and then the charge
 * has to gather again, which is when it can be reached.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wild elemental of thunder. */
export const WILD_THUNDER = defineMonster({
	species: {
		role: "rusher",
		stratum: "frozen",
		manner: "circle",
		speed: 82,
		sight: 140,
		power: 1.4,
		protection: 0.2,
		life: 1,
		patience: { base: 0.4, each: 0.5 },
		moves: [
			{
				id: "arc-leap",
				kind: "run",
				windup: 0.5,
				rest: 0.9,
				cost: 26,
				range: { from: 24, to: 120 },
				time: 0.34,
				speed: 300,
				touch: 12,
				next: "second-leap",
			},
			{
				id: "second-leap",
				kind: "run",
				follow: true,
				windup: 0.42,
				rest: 1.5,
				cost: 26,
				range: { from: 0, to: 170 },
				time: 0.34,
				speed: 300,
				touch: 12,
			},
			{
				id: "thunderbolt",
				kind: "slam",
				mark: "shock",
				at: "hero",
				windup: 0.8,
				rest: 1.2,
				cost: 32,
				range: { from: 60, to: 170 },
				radius: 18,
				cooldown: 3,
			},
		],
	},
	nature: { weak: "earth", resists: ["lightning", "slash"] },
	spoils: { part: "ear" },
	named: "spirits",
	roams: "anywhere",
	flies: true,
});
