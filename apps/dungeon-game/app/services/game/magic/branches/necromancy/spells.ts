/**
 * Necromancy: every spell calls somebody who fights beside the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

/** The branch of necromancy. */
export const NECROMANCY = branch({
	damage: "darkness",
	spells: {
		"skeleton-warrior": {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "reflect" },
			],
			numbers: {
				power: { from: 1.25, to: 1.45 },
				mana: { from: 18, to: 20 },
				cooldown: { from: 15, to: 13 },
				chant: 0,
				bite: 1,
				range: 80,
			},
		},
		"skeleton-archer": {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "pierce" },
				{ level: 10, effect: "multiply" },
				{ level: 20, effect: "stun" },
			],
			numbers: {
				power: { from: 0.52, to: 0.58 },
				mana: { from: 26, to: 28.5 },
				cooldown: { from: 30, to: 26 },
				chant: 0,
				bite: 1,
				range: 80,
			},
		},
		"skeleton-mage": {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "poison" },
				{ level: 10, effect: "multiply" },
				{ level: 20, effect: "explode" },
				{ level: 35, effect: "chase" },
			],
			numbers: {
				power: { from: 1.25, to: 1.45 },
				mana: { from: 38, to: 42 },
				cooldown: { from: 34, to: 30 },
				chant: 1.3,
				bite: 1,
				range: 80,
			},
		},
		"raise-fallen": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "poison" },
				{ level: 20, effect: "explode" },
				{ level: 35, effect: "stun" },
			],
			numbers: {
				power: { from: 2, to: 2.3 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 40, to: 36 },
				chant: 1.5,
				bite: 1,
				range: 80,
			},
		},
	},
	zones: [],
	falls: [],
	shapes: {},
	foe: [
		{ kind: "shoot", shot: "dart", speed: 170, power: 1.1, cooldown: 2.2 },
		{
			kind: "slam",
			mark: "bite",
			at: "hero",
			shape: "chase",
			windup: 0.9,
			radius: 15,
			count: 6,
			gap: 0.35,
			cooldown: 6,
		},
	],
});
