/**
 * The wild elemental of earth: nothing moves it. No blow stops what it has begun, and the ground answers its fists in a
 * line of stones, so whoever faces it steps aside and comes in from there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wild elemental of earth. */
export const WILD_EARTH = defineMonster({
	species: {
		role: "armored",
		stratum: "caves",
		manner: "approach",
		speed: 26,
		sight: 120,
		power: 1.9,
		protection: 1.6,
		life: 1,
		shield: 0.8,
		turn: { shielded: 0.35, bare: 0.35 },
		patience: { base: 0.5, each: 0.4 },
		commits: true,
		moves: [
			{
				id: "stone-row",
				kind: "slam",
				mark: "rubble",
				at: "self",
				shape: "line",
				windup: 0.85,
				rest: 1.5,
				cost: 38,
				range: { from: 30, to: 140 },
				radius: 14,
				count: 5,
				gap: 0.13,
				apart: 26,
			},
			{
				id: "earth-fists",
				kind: "slam",
				mark: "slam",
				at: "self",
				windup: 0.75,
				rest: 1.5,
				cost: 34,
				range: { from: 0, to: 34 },
				radius: 38,
			},
		],
	},
	nature: { weak: "wind", resists: ["earth", "slash"] },
	spoils: { part: "ear" },
	named: "stones",
	roams: "anywhere",
	missions: ["giant", "anvil"],
	avoids: ["shadow"],
});
