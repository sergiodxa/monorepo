/**
 * The forge: magic for whoever fights with a weapon, as strong as the weapon in their hands and with its type of
 * damage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { EDGE, FLOATING, PLANTED, RAIN } from "./balance";

/** The branch of the forge. */
export const FORGE = branch({
	damage: "slash",
	isWielded: true,
	spells: {
		"enchanted-edge": {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "burn" },
			],
			numbers: {
				power: { from: 1.25, to: 1.5 },
				mana: { from: 10, to: 11 },
				cooldown: { from: 15, to: 14 },
				chant: 0,
				bite: 0.1,
				range: 0,
			},
		},
		"floating-shield": {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "reflect" },
				{ level: 20, effect: "multiply" },
			],
			numbers: {
				power: { from: 1, to: 2.2 },
				mana: { from: 18, to: 23 },
				cooldown: { from: 26, to: 20 },
				chant: 0,
				bite: FLOATING.bite,
				range: 0,
			},
		},
		"sword-rain": {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "multiply" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 2.2, to: 3.6 },
				mana: { from: 34, to: 41 },
				cooldown: { from: 16, to: 11 },
				chant: 1.1,
				bite: 1,
				range: 130,
			},
			stun: 0.6,
		},
		"living-armor": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "cover" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "reflect" },
			],
			numbers: {
				power: { from: 2.1, to: 2.6 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 1.2,
				range: 80,
			},
		},
	},
	zones: ["planted"],
	falls: ["sword"],
	shapes: { EDGE, FLOATING, PLANTED, RAIN },
	foe: [
		{ kind: "shoot", shot: "dart", speed: 190, power: 1.2, cooldown: 2.4 },
		{
			kind: "slam",
			mark: "slam",
			at: "hero",
			shape: "ring",
			windup: 0.9,
			radius: 15,
			count: 6,
			gap: 0.1,
			apart: 34,
			cooldown: 6,
		},
	],
});
