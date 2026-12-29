/**
 * The dark mage: it draws a circle in the air and lets out two slow bolts, one after the other. When somebody comes close it goes up in
 * smoke, and a wisp on the floor shows where it is about to come out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The dark mage. */
export const DARK_MAGE = defineMonster({
	species: {
		role: "shooter",
		stratum: "frozen",
		manner: "distance",
		speed: 36,
		sight: 168,
		power: 1.5,
		protection: 0.6,
		life: 1,
		keeps: { near: 64, far: 112 },
		patience: { base: 0.6, each: 0.4 },
		moves: [
			{
				id: "dark-bolts",
				kind: "shoot",
				shot: "gloom",
				windup: 0.7,
				rest: 1.15,
				cost: 34,
				range: { from: 0, to: 160 },
				speed: 92,
				times: 2,
				gap: 0.4,
			},
			{
				id: "mage-smoke",
				kind: "dive",
				mark: "shock",
				windup: 0.4,
				rest: 0.8,
				cost: 0,
				range: { from: 0, to: 0 },
				time: 0.9,
				radius: 0,
				follow: true,
				cooldown: 7,
			},
		],
	},
	nature: { weak: "pierce", resists: ["darkness", "lightning"] },
	spoils: { arms: [{ type: "weapon", weapon: "staff" }] },
	named: "folk",
	missions: ["omen"],
});

/** The smoke of a mage: how near somebody has to come, and how far from them it comes out. */
export const SMOKE = { near: 40, away: 96 } as const;
