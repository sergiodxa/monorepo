/**
 * The Succubus: she reaches out with a thread of pale light that draws stamina and mana out of the character, and life at its
 * end if nobody cuts it. A blow cuts it, and so does walking far enough away or behind a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/**
 * The thread: the distance it breaks at, in pixels, what it draws each second, the share of her power it takes life with
 * if it lasts whole, the share of her armor it mends, and the seconds she is left open for when it is cut.
 */
export const PALE_THREAD = {
	breaks: 104,
	stamina: 36,
	mana: 9,
	power: 0.6,
	mends: 0.4,
	open: 1,
} as const;

/** The succubus. */
export const SUCCUBUS = defineMonster({
	species: {
		role: "rusher",
		stratum: "forge",
		manner: "circle",
		speed: 66,
		sight: 150,
		power: 1.7,
		protection: 1.1,
		life: 1,
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "pale-thread",
				kind: "sweep",
				windup: 0.8,
				rest: 1.3,
				cost: 40,
				range: { from: 26, to: 88 },
				reach: 0,
				arc: 0,
				time: 2.1,
				cooldown: 5.5,
			},
			{
				id: "succubus-claws",
				kind: "sweep",
				windup: 0.5,
				rest: 0.95,
				cost: 26,
				range: { from: 0, to: 60 },
				reach: 30,
				arc: 1,
				time: 0.22,
				step: 175,
			},
		],
	},
	nature: { weak: "light", resists: ["fire", "darkness"] },
	spoils: { part: "wing" },
	named: "folk",
	missions: ["upright"],
	avoids: ["thirst", "shadow", "embers"],
});
