/**
 * The goblin mage: it reads from a book it does not understand. Its fire flies slowly and bursts where it lands,
 * and one time out of a few it goes off in its own hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The goblin mage. */
export const GOBLIN_MAGE = defineMonster({
	species: {
		role: "shooter",
		stratum: "caves",
		manner: "distance",
		speed: 54,
		sight: 144,
		power: 1.2,
		protection: 0.3,
		life: 1,
		patience: { base: 0.4, each: 0.3 },
		keeps: { near: 74, far: 118 },
		moves: [
			{
				id: "wild-flame",
				kind: "shoot",
				shot: "fire",
				windup: 0.75,
				rest: 1.3,
				cost: 34,
				range: { from: 0, to: 146 },
				speed: 96,
				effects: { burn: 1.6 },
			},
		],
	},
	nature: { weak: "water", resists: ["fire", "earth"] },
	spoils: { part: "ear", arms: [{ type: "weapon", weapon: "staff" }] },
	named: "folk",
	missions: ["prey"],
	avoids: ["embers"],
});

/**
 * How its spell goes wrong: which one of how many, the seconds it stares at the book before it bursts, how far that
 * reaches in pixels, its power on the first floor, the share of it other foes take and the seconds it rests after.
 */
export const MISFIRE = {
	every: 3,
	lands: 0.55,
	radius: 24,
	power: 0.9,
	foes: 1,
	rests: 2.4,
} as const;
