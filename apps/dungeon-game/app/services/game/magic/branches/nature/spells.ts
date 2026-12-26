/**
 * Nature: every spell calls an animal, and each one has another job beside the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

/** The branch of nature. */
export const NATURE = branch({
	damage: "slash",
	object: "horn",
	spells: {
		wolf: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.1, to: 1.35 },
				mana: { from: 18, to: 20 },
				cooldown: { from: 15, to: 13 },
				chant: 0,
				bite: 0.8,
				range: 80,
			},
		},
		hawk: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "pierce" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.15, to: 1.4 },
				mana: { from: 26, to: 28.5 },
				cooldown: { from: 28, to: 25 },
				chant: 0,
				bite: 0.9,
				range: 80,
			},
		},
		bear: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "push" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 1.9, to: 2.4 },
				mana: { from: 38, to: 42 },
				cooldown: { from: 34, to: 30 },
				chant: 1.3,
				bite: 1.2,
				range: 80,
			},
		},
		"white-stag": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "mana" },
				{ level: 10, effect: "stamina" },
				{ level: 20, effect: "endure" },
				{ level: 35, effect: "slow" },
			],
			numbers: {
				power: { from: 1.4, to: 1.7 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 0.8,
				range: 80,
			},
		},
	},
	zones: [],
	falls: [],
	shapes: {},
	foe: [
		{ kind: "shoot", shot: "stone", speed: 190, power: 0.8, count: 3, spread: 0.3, cooldown: 2.6 },
		{
			kind: "slam",
			mark: "roots",
			at: "hero",
			shape: "ring",
			windup: 0.95,
			radius: 16,
			count: 6,
			gap: 0.08,
			apart: 34,
			cooldown: 6,
		},
	],
});
