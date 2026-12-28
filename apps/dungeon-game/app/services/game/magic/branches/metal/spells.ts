/**
 * The branch of metal: the damage of a blade, each spell by its rank, and what a foe who knows it casts. It gets
 * through armor, and decides where everybody stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { CLAMP, HOOK, MAGNET, NAIL } from "./balance";

/** The branch of metal. */
export const METAL = branch({
	damage: "pierce",
	spells: {
		nail: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "pierce" },
				{ level: 10, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.9, to: 3.4 },
				mana: { from: 8, to: 11 },
				cooldown: { from: 0.95, to: 0.55 },
				chant: 0,
				bite: 0.9,
				range: 220,
			},
			bolt: { speed: 330, radius: 3, count: 3, spread: 0.22 },
			ignores: NAIL.ignores,
		},
		chains: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "multiply" },
			],
			numbers: {
				power: { from: 3, to: 6.4 },
				mana: { from: 17, to: 22 },
				cooldown: { from: 5, to: 3.3 },
				chant: 0,
				bite: 1.3,
				range: 125,
			},
			stun: HOOK.stun,
		},
		magnet: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "slow" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 4.8, to: 12 },
				mana: { from: 34, to: 41 },
				cooldown: { from: 15, to: 10 },
				chant: 1.1,
				bite: 2,
				range: 130,
			},
			stun: 1.2,
		},
		"iron-beast": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 2.2, to: 2.7 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 1.2,
				range: 80,
			},
		},
	},
	zones: ["hook", "magnet", "clamp"],
	falls: [],
	shapes: { CLAMP, HOOK, MAGNET, NAIL },
	foe: [
		{ kind: "shoot", shot: "nail", speed: 240, power: 1.1, cooldown: 2.4 },
		{
			kind: "slam",
			mark: "slam",
			at: "self",
			shape: "line",
			windup: 0.9,
			radius: 14,
			count: 6,
			gap: 0.08,
			apart: 26,
			cooldown: 6,
		},
	],
});
