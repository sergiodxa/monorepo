/**
 * The Kappa: a shell in front and a dish of water on its head. Breaking the shell spills the water, and it is weak until
 * it gets to some more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/**
 * What spilling its water does: how much harder every hit lands on it and how slowly it walks, the seconds before it
 * goes for more, and the ones it takes to fill the dish.
 */
export const SPILL = { weaker: 1.5, walks: 0.8, waits: 2, fills: 1.5 } as const;

/** The Kappa. */
export const KAPPA = defineMonster({
	species: {
		role: "armored",
		stratum: "ruins",
		manner: "approach",
		speed: 40,
		sight: 126,
		power: 1.7,
		protection: 1.4,
		life: 1,
		shield: 0.9,
		turn: { shielded: 0.65, bare: 0.2 },
		patience: { base: 0.35, each: 0.3 },
		moves: [
			{
				id: "kappa-slap",
				kind: "slam",
				mark: "wave",
				at: "self",
				windup: 0.6,
				rest: 1,
				cost: 28,
				range: { from: 0, to: 36 },
				radius: 34,
				effects: { push: 0.6 },
			},
			{
				id: "kappa-roll",
				kind: "run",
				windup: 0.55,
				rest: 1.1,
				cost: 34,
				range: { from: 36, to: 130 },
				time: 0.7,
				speed: 190,
				stun: 0.9,
			},
		],
	},
	nature: { weak: "blunt", resists: ["water", "slash"] },
	spoils: { part: "hide", arms: [{ type: "shield" }] },
	named: "beasts",
	avoids: ["shadow"],
});
