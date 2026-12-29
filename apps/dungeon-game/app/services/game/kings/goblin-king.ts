/**
 * The goblin king: it stays behind its goblins and calls more with a horn. Left alone it runs, until it has
 * to stop for breath. Past half of its life it also throws kegs with the fuse lit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Its club, for whoever gets through. */
const CLUB: Move = {
	id: "club",
	kind: "sweep",
	windup: 0.6,
	rest: 1.1,
	cost: 28,
	range: { from: 0, to: 36 },
	reach: 36,
	arc: 1.2,
	time: 0.24,
	step: 70,
};

/** The goblin king. */
export const GOBLIN_KING: King = {
	species: {
		...REIGN,
		stratum: "caves",
		power: 1.7,
		protection: 1.4,
		life: 11,
		manner: "court",
		speed: 50,
		moves: [{ ...HORN, id: "horn", brings: ["goblin"], cooldown: 11 }, CLUB],
		phases: [
			{
				manner: "court",
				speed: 50,
				moves: [
					{ ...HORN, id: "horn", brings: ["goblin", "goblin-lancer", "goblin"], cooldown: 11 },
					CLUB,
				],
			},
			{
				manner: "court",
				speed: 58,
				opens: "horn",
				moves: [
					{
						...HORN,
						id: "horn",
						brings: ["goblin", "goblin-shield", "goblin-lancer", "goblin"],
						rouses: 5,
						cooldown: 12,
					},
					CLUB,
					{
						id: "keg",
						kind: "throw",
						windup: 0.75,
						rest: 1.2,
						cost: 34,
						range: { from: 40, to: 190 },
						flies: 0.75,
						fuse: 0.8,
						height: 36,
						radius: 27,
						cooldown: 3.5,
					},
				],
			},
		],
	},
	nature: { weak: "slash", resists: ["earth", "darkness"] },
	court: ["goblin", "goblin-archer", "goblin-lancer", "goblin-mage", "goblin-shield"],
	realm: { styles: ["caves"] },
	flees: true,
};
