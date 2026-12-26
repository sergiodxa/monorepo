/**
 * Darkness: it wears foes out little by little, and takes their sight and their strength.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { MIST, ECLIPSE } from "./balance";

/** The branch of darkness. */
export const DARKNESS = branch({
	damage: "darkness",
	spells: {
		"venom-dart": {
			rank: "basic",
			innate: ["poison"],
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.3, to: 2.4 },
				mana: { from: 7.5, to: 11 },
				cooldown: { from: 1.1, to: 0.75 },
				chant: 0,
				bite: 0.5,
				range: 180,
			},
			bolt: { speed: 240, radius: 3, count: 3, spread: 0.24 },
			poison: 3,
		},
		mist: {
			rank: "advanced",
			innate: ["poison"],
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "chase" },
			],
			numbers: {
				power: { from: 0.9, to: 2.2 },
				mana: { from: 23, to: 30 },
				cooldown: { from: 9.5, to: 6.5 },
				chant: 0,
				bite: 0.2,
				range: 110,
			},
			poison: 2,
		},
		eclipse: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "poison" },
				{ level: 20, effect: "stamina" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 2, to: 5.2 },
				mana: { from: 40, to: 48 },
				cooldown: { from: 19, to: 12 },
				chant: 1.6,
				bite: 0.5,
				range: 0,
			},
			poison: 2.5,
			returns: ECLIPSE.returns,
		},
		shadow: {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "poison" },
				{ level: 10, effect: "slow" },
				{ level: 20, effect: "multiply" },
				{ level: 35, effect: "stun" },
			],
			numbers: {
				power: { from: 1.7, to: 1.95 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 40, to: 34 },
				chant: 1.5,
				bite: 1.2,
				range: 80,
			},
		},
	},
	zones: ["mist", "eclipse"],
	falls: [],
	shapes: { MIST, ECLIPSE },
	foe: [
		{
			kind: "shoot",
			shot: "dart",
			speed: 200,
			count: 3,
			spread: 0.24,
			power: 0.8,
			cooldown: 2.5,
		},
		{
			kind: "slam",
			mark: "venom",
			at: "hero",
			shape: "ring",
			windup: 0.95,
			radius: 16,
			count: 5,
			gap: 0,
			apart: 34,
			lasts: 2,
			cooldown: 6,
		},
	],
});
