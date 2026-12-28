/**
 * Water: it soaks whoever it touches, so lightning and ice hurt them more, and carries foes away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { CRASH, GEYSER, TIDE } from "./balance";

/** The branch of water. */
export const WATER = branch({
	damage: "water",
	sways: true,
	spells: {
		"water-jet": {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "soak" },
				{ level: 10, effect: "pierce" },
			],
			numbers: {
				power: { from: 1.7, to: 3.1 },
				mana: { from: 8, to: 12 },
				cooldown: { from: 1, to: 0.65 },
				chant: 0,
				bite: 1,
				range: 180,
			},
			bolt: { speed: 240, radius: 5, count: 1, spread: 0 },
			push: { plain: 110, strong: 110 },
		},
		geyser: {
			rank: "advanced",
			innate: ["stun"],
			improvements: [
				{ level: 5, effect: "soak" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "multiply" },
			],
			numbers: {
				power: { from: 3.5, to: 7.8 },
				mana: { from: 20, to: 25 },
				cooldown: { from: 5, to: 3.2 },
				chant: 0,
				bite: 1.4,
				range: 130,
			},
			stun: 1,
		},
		"tidal-wave": {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "soak" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "reach" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 4, to: 10 },
				mana: { from: 38, to: 45.5 },
				cooldown: { from: 17, to: 11 },
				chant: 1.4,
				bite: 1.4,
				range: 260,
			},
			stun: 1.1,
			push: { plain: 0, strong: 0 },
		},
		cyclops: {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "soak" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "reach" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 2.8, to: 3.2 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 1.3,
				range: 80,
			},
		},
	},
	zones: ["swell"],
	falls: ["geyser"],
	shapes: { GEYSER, TIDE, CRASH },
	foe: [
		{
			kind: "shoot",
			shot: "water",
			speed: 185,
			power: 1.05,
			cooldown: 2.4,
		},
		{
			kind: "slam",
			mark: "wave",
			at: "hero",
			shape: "chase",
			windup: 0.9,
			radius: 24,
			count: 2,
			gap: 0.7,
			cooldown: 6,
		},
	],
});
