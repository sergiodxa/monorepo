/**
 * The Gargoyle: it waits among the statues, as still as they are, with a spark in its eyes. Somebody who comes
 * near sees its shadow over them before it lands; somebody who strikes first knocks it off its feet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** How long a blow that finds it still waiting leaves it open, in seconds. */
export const TOPPLED = 1.5;

/** The Gargoyle. */
export const GARGOYLE = defineMonster({
	species: {
		role: "ambusher",
		stratum: "caves",
		manner: "approach",
		speed: 32,
		sight: 124,
		power: 1.5,
		protection: 1.2,
		life: 1,
		patience: { base: 0.35, each: 0.3 },
		hides: true,
		moves: [
			{
				id: "stone-dive",
				kind: "dive",
				mark: "slam",
				windup: 0.55,
				rest: 1.5,
				cost: 40,
				range: { from: 0, to: 220 },
				blind: true,
				time: 1.15,
				radius: 20,
				cooldown: 5.5,
			},
			{
				id: "stone-claw",
				kind: "sweep",
				windup: 0.54,
				rest: 0.95,
				cost: 28,
				range: { from: 0, to: 34 },
				reach: 30,
				arc: 1,
				time: 0.2,
				step: 40,
				power: 0.8,
			},
		],
	},
	nature: { weak: "blunt", resists: ["pierce", "fire"] },
	spoils: { part: "wing" },
	named: "stones",
	avoids: ["shadow", "embers"],
});
