/**
 * The wild elemental of water: it lets itself fall into a puddle and comes up under whoever it is after, and every blow of
 * it leaves the floor wet. It goes faster over water, so a dry spot is the place to wait for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wild elemental of water. */
export const WILD_WATER = defineMonster({
	species: {
		role: "rusher",
		stratum: "ruins",
		manner: "approach",
		speed: 44,
		sight: 128,
		power: 1.5,
		protection: 0.8,
		life: 1,
		patience: { base: 0.4, each: 0.45 },
		moves: [
			{
				id: "surge",
				kind: "slam",
				mark: "wave",
				at: "self",
				shape: "line",
				windup: 0.7,
				rest: 1.3,
				cost: 34,
				range: { from: 0, to: 90 },
				radius: 13,
				count: 4,
				gap: 0.12,
				apart: 22,
				widens: 3,
				effects: { drag: -26 },
			},
			{
				id: "undertow",
				kind: "dive",
				mark: "wave",
				windup: 0.55,
				rest: 1.5,
				cost: 34,
				range: { from: 60, to: 220 },
				cooldown: 4,
				blind: true,
				time: 1.6,
				radius: 18,
				travels: 96,
			},
		],
	},
	nature: { weak: "lightning", resists: ["water", "blunt"] },
	spoils: { part: "ear" },
	named: "spirits",
	roams: "anywhere",
	avoids: ["embers"],
});

/** What it leaves where it comes up, and how many times faster it goes over water. */
export const WAKE = { radius: 22, lasts: 6, wet: 1.45 } as const;
