/**
 * Lightning: quick to cast, it goes from one foe to the next and stuns them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { CHAIN, STORM, CHARGE_LEFT } from "./balance";

/** The branch of lightning. */
export const LIGHTNING = branch({
	damage: "lightning",
	spells: {
		spark: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "stun" },
				{ level: 10, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.2, to: 2.3 },
				mana: { from: 5.5, to: 8 },
				cooldown: { from: 0.75, to: 0.55 },
				chant: 0,
				bite: 0.6,
				range: 96,
			},
			bolt: { speed: 320, radius: 3, count: 3, spread: 0.3 },
			stun: 0.55,
		},
		"chain-lightning": {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "stun" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "mana" },
			],
			numbers: {
				power: { from: 2.6, to: 5.4 },
				mana: { from: 18, to: 23.5 },
				cooldown: { from: 4, to: 2.6 },
				chant: 0,
				bite: 1,
				range: 120,
			},
			stun: 1,
		},
		storm: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "stun" },
				{ level: 10, effect: "push" },
				{ level: 20, effect: "area" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 3, to: 7.8 },
				mana: { from: 40, to: 48 },
				cooldown: { from: 18, to: 12 },
				chant: 1.6,
				bite: 0.8,
				range: 0,
			},
			stun: 1,
		},
		"thunder-elemental": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "stun" },
				{ level: 10, effect: "bounce" },
				{ level: 20, effect: "endure" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 1.5, to: 1.7 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 38, to: 32 },
				chant: 1.5,
				bite: 0.9,
				range: 80,
			},
		},
	},
	zones: ["charge"],
	falls: ["bolt"],
	shapes: { CHAIN, STORM, CHARGE_LEFT },
	foe: [
		{ kind: "shoot", shot: "bolt", speed: 230, cooldown: 2.5 },
		{
			kind: "slam",
			mark: "shock",
			at: "hero",
			shape: "chase",
			windup: 0.85,
			radius: 17,
			count: 4,
			gap: 0.45,
			cooldown: 6,
		},
	],
});
