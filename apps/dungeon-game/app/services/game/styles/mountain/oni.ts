/**
 * The oni: it swings its iron club wide, and jumps on top of whoever keeps away. Badly hurt it turns red with rage, and
 * from then on it hits harder but takes longer to get its breath back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The oni. */
export const ONI = defineMonster({
	species: {
		role: "armored",
		stratum: "frozen",
		manner: "approach",
		speed: 33,
		sight: 134,
		power: 1.55,
		protection: 1.5,
		life: 2,
		shield: 1,
		turn: { shielded: 0.75, bare: 0.3 },
		patience: { base: 0.4, each: 0.25 },
		moves: [
			{
				id: "oni-club",
				kind: "sweep",
				windup: 0.65,
				rest: 1.05,
				cost: 30,
				range: { from: 0, to: 50 },
				reach: 42,
				arc: 1.15,
				time: 0.24,
				step: 80,
			},
			{
				id: "oni-leap",
				kind: "slam",
				mark: "rubble",
				at: "hero",
				windup: 0.9,
				rest: 1.25,
				cost: 34,
				range: { from: 40, to: 116 },
				radius: 26,
				cooldown: 3.5,
				effects: { stun: 0.4 },
			},
		],
	},
	nature: { weak: "ice", resists: ["blunt", "darkness"] },
	spoils: { part: "hide", arms: [{ type: "weapon", weapon: "hammer" }] },
	named: "folk",
	missions: ["giant", "anvil", "omen", "champion"],
});

/**
 * The rage of an oni: the share of its life it starts under, how many times harder it hits, how much longer it rests,
 * and the share of the warning of its jump it stays on the floor for.
 */
export const RAGE = { under: 0.5, harder: 1.3, rests: 1.45, crouches: 0.62 } as const;
