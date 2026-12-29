/**
 * The Live Bomb: it runs up on two claws and lights its own fuse, and nothing around it is spared when it goes. A blow never
 * breaks it: it sends it rolling, lit, to whoever is on the way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/**
 * How it goes off: the seconds its fuse burns for once lit, the least it has left after a blow and after somebody else's
 * fire, how fast a blow sends it and how much of that it loses each second, how near another foe stops it, and its blast.
 */
export const LIVE_BOMB_FUSE = {
	fuse: 1.2,
	rolled: 0.75,
	caught: 0.3,
	speed: 215,
	slows: 1.5,
	bump: 15,
	blast: { radius: 34, power: 1, foes: 2.2, burn: 1 },
} as const;

/** The live bomb. */
export const LIVE_BOMB = defineMonster({
	species: {
		role: "swarm",
		stratum: "forge",
		manner: "approach",
		speed: 62,
		sight: 128,
		power: 1.7,
		protection: 0.2,
		life: 0.5,
		patience: { base: 0.15, each: 0.25 },
		moves: [
			{
				id: "bomb-fuse",
				kind: "slam",
				mark: "burst",
				at: "self",
				windup: LIVE_BOMB_FUSE.fuse,
				rest: 1,
				cost: 20,
				range: { from: 0, to: 26 },
				radius: LIVE_BOMB_FUSE.blast.radius,
			},
		],
	},
	nature: { weak: "water", resists: ["fire", "blunt"] },
	spoils: { part: "ear" },
	named: "crawlers",
	avoids: ["burst", "embers", "shadow", "mirror", "thirst"],
});
