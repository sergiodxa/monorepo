/**
 * The Lava Snake: where a room has lava it swims under it, out of reach, puts its head out to spit, and throws
 * itself at whoever comes near the bank. It lies there out of the lava, and has to crawl back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/**
 * How it lives in the lava: from how far it sees somebody, and hears them behind a pillar, how fast it swims, crawls and leaps, in pixels and
 * pixels each second, how close a leap brings it, from where it slides straight into the lava, the seconds it
 * stays under before it comes up, and the ones it looks for a way to its prey before it goes through the floor.
 */
export const LAVA = {
	sight: 134,
	hears: 48,
	swim: 62,
	crawl: 58,
	leap: 215,
	near: 14,
	bank: 26,
	under: 1,
	patience: 4,
} as const;

/** The Lava Snake. */
export const LAVA_SNAKE = defineMonster({
	species: {
		role: "ambusher",
		stratum: "forge",
		manner: "approach",
		speed: 40,
		sight: 134,
		power: 1.6,
		protection: 0.9,
		life: 1,
		patience: { base: 0.3, each: 0.35 },
		hides: true,
		moves: [
			{
				id: "lava-surge",
				kind: "dive",
				mark: "fire",
				windup: 0.45,
				rest: 1.5,
				cost: 36,
				range: { from: 30, to: 220 },
				blind: true,
				time: 1.05,
				radius: 15,
				effects: { burn: 1.5 },
			},
			{
				id: "lava-lunge",
				kind: "sweep",
				windup: 0.6,
				rest: 1.7,
				cost: 34,
				range: { from: 0, to: 78 },
				reach: 20,
				arc: 1.4,
				time: 0.42,
				effects: { burn: 1.5 },
			},
			{
				id: "lava-spit",
				kind: "shoot",
				shot: "fire",
				windup: 0.7,
				rest: 1.2,
				cost: 32,
				range: { from: 40, to: 180 },
				speed: 130,
				power: 0.8,
				effects: { burn: 1.5 },
			},
		],
	},
	nature: { weak: "ice", resists: ["fire", "pierce"] },
	spoils: { part: "fang" },
	named: "beasts",
	avoids: ["shadow", "embers", "mirror"],
});
