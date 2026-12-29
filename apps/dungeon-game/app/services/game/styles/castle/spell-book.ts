/**
 * The spellbook: it flutters shut until it opens at a page, whose color says what comes out of it. It turns one page
 * after another, always in the same order, so whoever has seen two knows the third.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The spellbook. Its moves are its pages, in the order it turns them. */
export const SPELL_BOOK = defineMonster({
	species: {
		role: "swarm",
		stratum: "frozen",
		manner: "flutter",
		speed: 56,
		sight: 150,
		power: 1.1,
		protection: 0.2,
		life: 1,
		patience: { base: 0.7, each: 0.5 },
		moves: [
			{
				id: "page-of-fire",
				kind: "shoot",
				shot: "fire",
				windup: 0.6,
				rest: 1.1,
				cost: 34,
				range: { from: 0, to: 130 },
				speed: 135,
				effects: { burn: 1.5 },
			},
			{
				id: "page-of-ice",
				kind: "shoot",
				shot: "ice",
				windup: 0.6,
				rest: 1.1,
				cost: 34,
				range: { from: 0, to: 130 },
				speed: 120,
				effects: { slow: 2 },
			},
			{
				id: "page-of-wind",
				kind: "shoot",
				shot: "wind",
				windup: 0.6,
				rest: 1.1,
				cost: 34,
				range: { from: 0, to: 130 },
				speed: 165,
				effects: { drag: -36 },
			},
		],
	},
	nature: { weak: "fire", resists: ["lightning", "darkness"] },
	spoils: {},
	named: "stones",
	flies: true,
	missions: ["prey"],
});
