/**
 * The Bronze Hound, from the dogs Hephaestus made: it hunts in pairs, one from each side, and leaps a moment
 * after the other does. One that is left alone circles until it sees a back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/**
 * How a pair hunts: how far from their prey they stand, how wide the angle between them has to be, as its cosine,
 * the lines through their prey they try in turn, and the seconds they look for their places before they attack from wherever they are.
 */
export const PAIR = {
	orbit: 58,
	apart: -0.6,
	patience: 2.6,
	near: 12,
	lines: [
		{ x: 1, y: 0 },
		{ x: 0, y: 1 },
		{ x: 0.7, y: 0.7 },
		{ x: 0.7, y: -0.7 },
	],
} as const;

/** The Bronze Hound. */
export const BRONZE_HOUND = defineMonster({
	species: {
		role: "rusher",
		stratum: "forge",
		manner: "circle",
		speed: 80,
		sight: 145,
		power: 1.5,
		protection: 1.4,
		life: 1,
		patience: { base: 0.6, each: 0.4 },
		moves: [
			{
				id: "bronze-leap",
				kind: "run",
				windup: 0.48,
				rest: 1,
				cost: 36,
				range: { from: 0, to: 86 },
				time: 0.36,
				speed: 240,
			},
		],
	},
	nature: { weak: "blunt", resists: ["pierce", "wind"] },
	spoils: { part: "fang" },
	named: "beasts",
	missions: ["prey", "pack", "reaping"],
});
