/**
 * War: it makes the character and whoever stands with them hit harder, and takes the will to fight from
 * their foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { BANNER, CRY, TERROR } from "./balance";

/** The branch of war. */
export const WAR = branch({
	damage: "slash",
	spells: {
		"battle-cry": {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "endure" },
			],
			numbers: {
				power: { from: 1.5, to: 2.4 },
				mana: { from: 9, to: 12 },
				cooldown: { from: 6, to: 5 },
				chant: 0,
				bite: 0.5,
				range: 0,
			},
			push: { plain: 190, strong: 330 },
		},
		banner: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "stamina" },
			],
			numbers: {
				power: { from: 2.2, to: 3.6 },
				mana: { from: 16, to: 22 },
				cooldown: { from: 13, to: 11 },
				chant: 0,
				bite: 1,
				range: 0,
			},
		},
		terror: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "pierce" },
				{ level: 35, effect: "bounce" },
			],
			numbers: {
				power: { from: 2.2, to: 4.6 },
				mana: { from: 34, to: 41 },
				cooldown: { from: 16, to: 11 },
				chant: 1.1,
				bite: 0.5,
				range: 120,
			},
		},
		"standard-bearer": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "stamina" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 1.3, to: 1.6 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 0.7,
				range: 80,
			},
		},
	},
	zones: ["banner"],
	falls: [],
	shapes: { CRY, BANNER, TERROR },
	foe: [
		{ kind: "shoot", shot: "spine", speed: 205, power: 1.2, cooldown: 2.5 },
		{
			kind: "slam",
			mark: "wave",
			at: "self",
			shape: "ring",
			windup: 1,
			radius: 18,
			count: 8,
			gap: 0,
			apart: 36,
			effects: { drag: -34 },
			cooldown: 6,
		},
	],
});
