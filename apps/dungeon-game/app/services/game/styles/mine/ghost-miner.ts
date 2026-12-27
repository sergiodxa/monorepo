/**
 * The Ghost Miner: it walks out of the wall nearest to the character, swings its pick once, and goes back into
 * the stone. The wall glows where it is about to come out, and it stands open after its swing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Ghost Miner. */
export const GHOST_MINER = defineMonster({
	species: {
		role: "ambusher",
		stratum: "caves",
		manner: "approach",
		speed: 40,
		sight: 124,
		power: 1.6,
		protection: 0.7,
		life: 1,
		patience: { base: 0.3, each: 0.25 },
		hides: true,
		moves: [
			{
				id: "haunt",
				kind: "dive",
				at: "wall",
				mark: "slam",
				windup: 0.5,
				rest: 0.35,
				cost: 22,
				range: { from: 0, to: 400 },
				blind: true,
				time: 1.3,
				radius: 0,
				cooldown: 3.4,
				next: "pick",
			},
			{
				id: "pick",
				kind: "sweep",
				windup: 0.6,
				rest: 1.25,
				cost: 32,
				range: { from: 0, to: 58 },
				reach: 34,
				arc: 1,
				time: 0.22,
				step: 95,
			},
		],
	},
	nature: { weak: "light", resists: ["darkness", "pierce"] },
	spoils: { part: "bone", arms: [{ type: "weapon", weapon: "hammer" }] },
	named: "spirits",
	isUndead: true,
	avoids: ["shadow", "embers"],
});

/**
 * When he walks instead of going back into the wall: how far from every wall his prey stands, and how near to
 * him, both in units, and the seconds he then waits before he may go in.
 */
export const STAYS_OUT = { wall: 44, near: 110, waits: 0.3 } as const;
