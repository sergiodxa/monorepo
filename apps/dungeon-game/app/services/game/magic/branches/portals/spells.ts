/**
 * Portals: a step that skips the way, places changed with a foe, and two doors that are one. It hurts by
 * going through, and always lets the character choose where to fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { BLINK, DOORS, SWAP } from "./balance";

/** The branch of portals. */
export const PORTALS = branch({
	damage: "pierce",
	spells: {
		blink: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "explode" },
			],
			numbers: {
				power: { from: 2.5, to: 4.4 },
				mana: { from: 8, to: 12 },
				cooldown: { from: 1, to: 0.7 },
				chant: 0,
				bite: 1.6,
				range: 96,
			},
		},
		swap: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "explode" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "stun" },
			],
			stun: SWAP.dazes,
			numbers: {
				power: { from: 3, to: 6.6 },
				mana: { from: 18, to: 24 },
				cooldown: { from: 4.5, to: 3 },
				chant: 0,
				bite: 2,
				range: 160,
			},
		},
		"two-doors": {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "explode" },
				{ level: 35, effect: "reach" },
			],
			numbers: {
				power: { from: 5, to: 12.5 },
				mana: { from: 36, to: 43 },
				cooldown: { from: 16, to: 10.5 },
				chant: 1.1,
				bite: 1.6,
				range: 160,
			},
		},
		"winged-messenger": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "multiply" },
				{ level: 35, effect: "stun" },
			],
			numbers: {
				power: { from: 1.5, to: 1.75 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 40, to: 34 },
				chant: 1.5,
				bite: 0.75,
				range: 80,
			},
		},
	},
	zones: ["doors"],
	falls: [],
	shapes: { BLINK, SWAP, DOORS },
	foe: [
		{ kind: "shoot", shot: "dart", speed: 240, power: 0.9, cooldown: 2.3 },
		{
			kind: "slam",
			mark: "shock",
			at: "hero",
			shape: "ring",
			windup: 0.9,
			radius: 15,
			count: 6,
			gap: 0.12,
			apart: 34,
			cooldown: 6,
		},
	],
});
