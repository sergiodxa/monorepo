/**
 * The Manticore: it shoots the spines of its tail in three volleys, each one wider than the one before, and then has to
 * wait for others to grow. Close to it there are only its paws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The manticore, as every list of species reads it. */
export const MANTICORE = defineMonster({
	species: {
		role: "shooter",
		stratum: "ruins",
		manner: "distance",
		keeps: { near: 60, far: 130 },
		speed: 46,
		sight: 180,
		power: 1.6,
		protection: 1,
		life: 2,
		grace: 7,
		patience: { base: 0.4, each: 0.5 },
		moves: [
			{
				id: "manticore-volley",
				kind: "shoot",
				shot: "spine",
				windup: 0.7,
				rest: 1,
				cost: 18,
				range: { from: 34, to: 190 },
				speed: 175,
				count: 1,
				power: 0.75,
				next: "manticore-fan",
			},
			{
				id: "manticore-fan",
				kind: "shoot",
				shot: "spine",
				windup: 0.5,
				rest: 1,
				cost: 18,
				range: { from: 0, to: 240 },
				speed: 175,
				count: 3,
				spread: 0.26,
				power: 0.75,
				next: "manticore-storm",
				follow: true,
			},
			{
				id: "manticore-storm",
				kind: "shoot",
				shot: "spine",
				windup: 0.55,
				rest: 2.4,
				cost: 24,
				range: { from: 0, to: 240 },
				speed: 175,
				count: 7,
				spread: 0.28,
				power: 0.75,
				follow: true,
			},
			{
				id: "manticore-paw",
				kind: "sweep",
				windup: 0.55,
				rest: 1,
				cost: 26,
				range: { from: 0, to: 34 },
				reach: 34,
				arc: 1.1,
				time: 0.25,
				effects: { push: 1 },
			},
		],
	},
	nature: { weak: "blunt", resists: ["pierce", "fire"] },
	spoils: { part: "hide" },
	named: "beasts",
	roams: "abyss",
});
