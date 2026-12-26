/**
 * Runes: signs thrown on the floor, which go off under whoever stands on them or wait for somebody to step
 * there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { BINDING, BLAST, RING, RUNES, TRACE } from "./balance";

/** The branch of runes. */
export const RUNIC = branch({
	damage: "blunt",
	object: "runestone",
	spells: {
		"blast-rune": {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "reach" },
			],
			numbers: {
				power: { from: 2, to: 3.6 },
				mana: { from: 10, to: 15 },
				cooldown: { from: 1.3, to: 0.85 },
				chant: 0,
				bite: 1,
				range: 140,
			},
			push: { plain: 90, strong: 260 },
		},
		"binding-rune": {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "explode" },
			],
			numbers: {
				power: { from: 2.6, to: 5.6 },
				mana: { from: 20, to: 26 },
				cooldown: { from: 5.5, to: 3.6 },
				chant: 0,
				bite: 1.2,
				range: 140,
			},
		},
		"runic-circle": {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 2.4, to: 6.1 },
				mana: { from: 38, to: 45.5 },
				cooldown: { from: 17, to: 11 },
				chant: 1,
				bite: 0.7,
				range: 0,
			},
			stun: 0.9,
			push: { plain: 240, strong: 240 },
		},
		"rune-guardian": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "pierce" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "multiply" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 1.3, to: 1.55 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 40, to: 34 },
				chant: 1.5,
				bite: 1,
				range: 110,
			},
		},
	},
	zones: ["blast-rune", "binding-rune", "trace", "chains", "runic"],
	falls: [],
	shapes: { RUNES, BLAST, BINDING, RING, TRACE },
	foe: [
		{ kind: "shoot", shot: "stone", speed: 190, power: 1.1, cooldown: 2.5 },
		{
			kind: "slam",
			mark: "burst",
			at: "hero",
			shape: "chase",
			windup: 0.95,
			radius: 20,
			count: 3,
			gap: 0.45,
			cooldown: 6,
		},
	],
});
