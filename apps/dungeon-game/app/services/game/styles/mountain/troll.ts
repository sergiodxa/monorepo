/**
 * The troll: its arm drags behind it and then sweeps half the room, and it stamps on whoever stays under it. Its
 * wounds and its hide close when nobody hits it for a moment, unless it burns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The troll. */
export const TROLL = defineMonster({
	species: {
		role: "armored",
		stratum: "frozen",
		manner: "approach",
		speed: 28,
		sight: 132,
		power: 2.2,
		protection: 1.7,
		life: 2,
		shield: 1,
		turn: { shielded: 0.7, bare: 0.35 },
		patience: { base: 0.4, each: 0.3 },
		moves: [
			{
				id: "drag-arm",
				kind: "sweep",
				windup: 0.7,
				rest: 1.15,
				cost: 34,
				range: { from: 0, to: 54 },
				reach: 48,
				arc: 1.25,
				time: 0.26,
				step: 60,
			},
			{
				id: "troll-stomp",
				kind: "slam",
				mark: "slam",
				at: "self",
				windup: 0.85,
				rest: 1.3,
				cost: 36,
				range: { from: 0, to: 34 },
				radius: 36,
				cooldown: 4,
				effects: { stun: 0.4 },
			},
		],
	},
	nature: { weak: "fire", resists: ["earth", "slash"] },
	spoils: { part: "hide", arms: [{ type: "weapon", weapon: "hammer" }] },
	named: "folk",
	missions: ["giant", "anvil", "champion"],
});

/**
 * How a troll heals: the seconds without a hit it waits for, the wounds it gets back every second, and what its hide
 * gets back of its shield and its armor meanwhile.
 */
export const HEALING = { after: 3, wounds: 0.16, hide: 0.08 } as const;
