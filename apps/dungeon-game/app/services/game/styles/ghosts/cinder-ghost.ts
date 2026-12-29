/**
 * The Cinder Ghost: it comes out of a wall far enough to throw the flame it holds, and leaves some fire where it came out.
 * Water puts its flame out for a while.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Cinder Ghost. */
export const CINDER_GHOST = defineMonster({
	species: {
		role: "ambusher",
		stratum: "forge",
		manner: "distance",
		speed: 40,
		sight: 136,
		power: 1.3,
		protection: 0.6,
		life: 1,
		keeps: { near: 56, far: 108 },
		patience: { base: 0.35, each: 0.3 },
		hides: true,
		moves: [
			{
				id: "ash-in",
				kind: "dive",
				at: "wall",
				mark: "slam",
				windup: 0.5,
				rest: 0.35,
				cost: 22,
				range: { from: 0, to: 400 },
				blind: true,
				time: 1.3,
				radius: 0,
				cooldown: 4,
				next: "last-flame",
			},
			{
				id: "last-flame",
				kind: "shoot",
				shot: "ghost-flame",
				windup: 0.65,
				rest: 1.3,
				cost: 32,
				range: { from: 0, to: 150 },
				speed: 118,
				count: 3,
				spread: 0.38,
				effects: { burn: 1.4 },
			},
		],
	},
	nature: { weak: "water", resists: ["fire", "pierce"] },
	spoils: { part: "bone" },
	named: "spirits",
	isUndead: true,
	roams: "anywhere",
	avoids: ["shadow", "embers"],
});

/** The fire it leaves where it comes out, and the seconds a hit of water keeps it from throwing any. */
export const ASHES = {
	flame: { radius: 13, lands: 0.6, lasts: 3, power: 0.5, effects: { burn: 1 } },
	out: 3,
} as const;
