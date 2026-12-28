/**
 * The spells of protection: a shield of light that sends shots back, a wall of shields, a gaze that turns to
 * stone, and a warrior of marble who stands in front of the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { BARRIER, GAZE, SHIELDS } from "./balance";

/** The branch of protection. */
export const PROTECTION = branch({
	damage: "blunt",
	spells: {
		barrier: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "reflect" },
			],
			numbers: {
				power: { from: 1.5, to: 2.5 },
				mana: { from: 9, to: 12 },
				cooldown: { from: 7, to: 6 },
				chant: 0,
				bite: 0.5,
				range: 0,
			},
			push: { plain: 170, strong: 170 },
		},
		"shield-wall": {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "reflect" },
			],
			numbers: {
				power: { from: 2.2, to: 3.6 },
				mana: { from: 18, to: 24 },
				cooldown: { from: 14, to: 11.5 },
				chant: 0,
				bite: 1,
				range: 0,
			},
			push: { plain: 150, strong: 150 },
		},
		"medusa-gaze": {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "explode" },
				{ level: 35, effect: "slow" },
			],
			numbers: {
				power: { from: 2, to: 4.2 },
				mana: { from: 34, to: 42 },
				cooldown: { from: 17, to: 12 },
				chant: 1.2,
				bite: 0.6,
				range: 0,
			},
		},
		"marble-warrior": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "cover" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "push" },
				{ level: 35, effect: "reflect" },
			],
			numbers: {
				power: { from: 1.5, to: 1.85 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 1,
				range: 80,
			},
		},
	},
	zones: ["shields"],
	falls: [],
	shapes: { BARRIER, SHIELDS, GAZE },
	foe: [
		{ kind: "shoot", shot: "stone", speed: 175, power: 1.2, cooldown: 2.5 },
		{
			kind: "slam",
			mark: "slam",
			at: "self",
			shape: "line",
			windup: 0.95,
			radius: 18,
			count: 4,
			gap: 0.08,
			apart: 32,
			effects: { drag: -30 },
			cooldown: 6,
		},
	],
});
