/**
 * Energy: magic of no element. Nobody is weak to it and nobody resists it, so it is worth the same against
 * any foe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { BEAM, OVERFLOW, SURGE } from "./balance";

/** The branch of energy. */
export const ENERGY = branch({
	damage: "energy",
	spells: {
		"energy-orb": {
			rank: "basic",
			innate: ["chase"],
			improvements: [
				{ level: 5, effect: "bounce" },
				{ level: 10, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.5, to: 2.6 },
				mana: { from: 9, to: 14 },
				cooldown: { from: 1.5, to: 1.35 },
				chant: 0,
				bite: 0.7,
				range: 260,
			},
			bolt: { speed: 210, radius: 5, count: 3, spread: 0.55, turns: 6 },
		},
		"energy-beam": {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "mana" },
				{ level: 20, effect: "bounce" },
			],
			numbers: {
				power: { from: 1.5, to: 3.4 },
				mana: { from: 16, to: 22 },
				cooldown: { from: 5.5, to: 3.5 },
				chant: 0,
				bite: 0.23,
				range: 170,
			},
			held: { least: BEAM.least, full: BEAM.full },
			returns: { gives: "mana", each: 0.5, most: 10 },
		},
		overflow: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 4.5, to: 11 },
				mana: { from: 28, to: 38 },
				cooldown: { from: 15, to: 10 },
				chant: 1,
				bite: 1.8,
				range: 0,
			},
			stun: 1.2,
		},
		"energy-spirit": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "chase" },
				{ level: 10, effect: "mana" },
				{ level: 20, effect: "multiply" },
				{ level: 35, effect: "pierce" },
			],
			numbers: {
				power: { from: 1.2, to: 1.45 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 0.28,
				range: 80,
			},
		},
	},
	zones: ["energy-beam"],
	falls: ["surge"],
	shapes: { BEAM, OVERFLOW, SURGE },
	foe: [
		{ kind: "shoot", shot: "energy", speed: 175, times: 2, gap: 0.22, windup: 0.8, cooldown: 2.7 },
		{ kind: "slam", mark: "burst", at: "self", windup: 1, radius: 46, cooldown: 6 },
	],
});
