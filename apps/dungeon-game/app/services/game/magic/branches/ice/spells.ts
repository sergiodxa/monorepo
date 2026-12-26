/**
 * Ice: it slows whoever it touches, and holds them still.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { BLIZZARD, PRISON } from "./balance";

/** The branch of ice. */
export const ICE = branch({
	damage: "ice",
	spells: {
		shard: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "pierce" },
			],
			numbers: {
				power: { from: 1.75, to: 3.2 },
				mana: { from: 8, to: 12 },
				cooldown: { from: 1, to: 0.65 },
				chant: 0,
				bite: 1,
				range: 210,
			},
			bolt: { speed: 260, radius: 3, count: 1, spread: 0 },
		},
		blizzard: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "chase" },
			],
			numbers: {
				power: { from: 1.4, to: 3.5 },
				mana: { from: 24, to: 31 },
				cooldown: { from: 9, to: 6 },
				chant: 0,
				bite: 0.34,
				range: 110,
			},
		},
		"ice-prison": {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "explode" },
				{ level: 20, effect: "area" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 4.6, to: 12 },
				mana: { from: 34, to: 41 },
				cooldown: { from: 14, to: 9 },
				chant: 1.1,
				bite: 2,
				range: 130,
			},
		},
		"ice-elemental": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 1.7, to: 1.95 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 1.4,
				range: 80,
			},
		},
	},
	zones: ["blizzard", "ice"],
	falls: ["prison"],
	shapes: { BLIZZARD, PRISON },
	foe: [
		{
			kind: "shoot",
			shot: "ice",
			speed: 185,
			count: 3,
			spread: 0.36,
			cooldown: 2.5,
			effects: { slow: 2 },
		},
		{
			kind: "slam",
			mark: "ice",
			at: "hero",
			shape: "ring",
			windup: 0.95,
			radius: 17,
			count: 6,
			gap: 0,
			apart: 38,
			cooldown: 6,
			effects: { slow: 2.5 },
		},
	],
});
