/**
 * The vampire: it opens its cape and glides at whoever is in front, and every blow it lands gives it life back. Badly
 * hurt it turns to mist, once, and takes shape again a few steps away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The vampire. */
export const VAMPIRE = defineMonster({
	species: {
		role: "rusher",
		stratum: "frozen",
		manner: "circle",
		speed: 58,
		sight: 146,
		power: 1.6,
		protection: 0.7,
		life: 1.6,
		patience: { base: 0.45, each: 0.35 },
		moves: [
			{
				id: "vampire-glide",
				kind: "run",
				windup: 0.55,
				rest: 1,
				cost: 34,
				range: { from: 0, to: 104 },
				time: 0.55,
				speed: 215,
				touch: 13,
			},
			{
				id: "vampire-mist",
				kind: "dive",
				mark: "shock",
				windup: 0.4,
				rest: 1.1,
				cost: 0,
				range: { from: 0, to: 0 },
				time: 1.3,
				radius: 0,
				follow: true,
			},
		],
	},
	nature: { weak: "light", resists: ["darkness", "slash"] },
	spoils: { part: "fang", arms: [{ type: "accessory", shape: "ring" }] },
	named: "folk",
	isUndead: true,
	missions: ["champion", "omen", "reaping"],
});

/**
 * What a vampire gets out of a fight: the life each blow it lands gives back, the share of its life under which it
 * turns to mist, and how far from the character it takes shape again.
 */
export const BLOOD = { gives: 0.5, mist: 0.5, away: 92 } as const;
