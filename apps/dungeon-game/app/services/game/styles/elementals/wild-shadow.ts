/**
 * The wild elemental of shadow: it sinks into the dark and comes out of it on another side, and leaves some of that dark on
 * the floor, where little can be seen. Its claws are short, so whoever turns in time answers first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wild elemental of shadow. */
export const WILD_SHADOW = defineMonster({
	species: {
		role: "ambusher",
		stratum: "caves",
		manner: "circle",
		speed: 58,
		sight: 128,
		power: 1.4,
		protection: 0.3,
		life: 1,
		hides: true,
		patience: { base: 0.45, each: 0.45 },
		moves: [
			{
				id: "shadow-claws",
				kind: "sweep",
				windup: 0.55,
				rest: 1.3,
				cost: 28,
				range: { from: 0, to: 40 },
				reach: 38,
				arc: 1,
				time: 0.2,
				step: 60,
			},
			{
				id: "sink",
				kind: "dive",
				mark: "shade",
				windup: 0.45,
				rest: 0.3,
				cost: 24,
				range: { from: 44, to: 220 },
				cooldown: 4,
				blind: true,
				time: 1.2,
				radius: 0,
				travels: 150,
				next: "shadow-claws",
			},
		],
	},
	nature: { weak: "light", resists: ["darkness", "slash"] },
	spoils: { part: "ear" },
	named: "spirits",
	roams: "anywhere",
	avoids: ["shadow"],
});

/** The dark it leaves where it comes out. */
export const GLOOM = { radius: 34, lasts: 5 } as const;
