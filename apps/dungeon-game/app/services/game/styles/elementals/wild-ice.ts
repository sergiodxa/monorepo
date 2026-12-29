/**
 * The wild elemental of ice: slow, and surrounded by a cold that holds the feet of whoever comes near. Its splinters go in
 * a line, so the way to it is around them and out of the cold again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wild elemental of ice. */
export const WILD_ICE = defineMonster({
	species: {
		role: "armored",
		stratum: "frozen",
		manner: "approach",
		speed: 32,
		sight: 128,
		power: 1.8,
		protection: 1.5,
		life: 1,
		shield: 0.7,
		turn: { shielded: 0.35, bare: 0.35 },
		patience: { base: 0.45, each: 0.4 },
		moves: [
			{
				id: "splinters",
				kind: "slam",
				mark: "ice",
				at: "self",
				shape: "line",
				windup: 0.8,
				rest: 1.4,
				cost: 36,
				range: { from: 34, to: 130 },
				radius: 12,
				count: 5,
				gap: 0.1,
				apart: 24,
				widens: 1.5,
				effects: { slow: 1 },
			},
			{
				id: "ice-fists",
				kind: "slam",
				mark: "ice",
				at: "hero",
				windup: 0.75,
				rest: 1.3,
				cost: 32,
				range: { from: 0, to: 40 },
				radius: 20,
				leaves: { kind: "frost", lasts: 5 },
			},
		],
	},
	nature: { weak: "fire", resists: ["ice", "pierce"] },
	spoils: { part: "ear" },
	named: "spirits",
	roams: "anywhere",
	missions: ["giant", "anvil"],
});

/** The cold around it: how far it reaches, in pixels, and the seconds it goes on slowing whoever leaves it. */
export const COLD = { reach: 46, slow: 0.35 } as const;
