/**
 * The wild elemental of fire: it runs into whoever it finds and leaves embers behind it, so the way it came is the one
 * way not to follow it by. As it falls, what it was burning with bursts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wild elemental of fire. */
export const WILD_FIRE = defineMonster({
	species: {
		role: "rusher",
		stratum: "forge",
		manner: "approach",
		speed: 58,
		sight: 130,
		power: 1.5,
		protection: 0.9,
		life: 1,
		patience: { base: 0.35, each: 0.4 },
		moves: [
			{
				id: "ember-run",
				kind: "run",
				windup: 0.6,
				rest: 1.1,
				cost: 34,
				range: { from: 40, to: 120 },
				time: 0.6,
				speed: 185,
				touch: 13,
				trail: { kind: "fire", lasts: 2.5, radius: 9 },
				effects: { burn: 1.2 },
			},
			{
				id: "ember-fists",
				kind: "sweep",
				windup: 0.5,
				rest: 1.1,
				cost: 30,
				range: { from: 0, to: 36 },
				reach: 36,
				arc: 1.1,
				time: 0.22,
				step: 40,
				effects: { burn: 1.2 },
			},
		],
	},
	nature: { weak: "ice", resists: ["fire", "pierce"] },
	spoils: { part: "ear" },
	named: "spirits",
	roams: "anywhere",
	missions: ["upright"],
	avoids: ["embers", "burst"],
});

/**
 * What bursts out of it as it falls: how far, the share of its power, the seconds of warning, the ones it leaves burning,
 * and what it multiplies on other foes.
 */
export const LAST_BLAZE = { radius: 40, power: 0.9, lands: 0.75, burn: 1.2, foes: 1 } as const;
