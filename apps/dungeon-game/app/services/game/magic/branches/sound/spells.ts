/**
 * Sound: magic that hurts little and stuns a lot. It throws a wave that comes back off the walls, bursts around
 * the character, has every blow ring on whoever is near, and calls a llama from the night sky.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { BOOM, ECHO, RESONANCE } from "./balance";

/** The branch of sound. */
export const SOUND = branch({
	damage: "blunt",
	spells: {
		"echo-wave": {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "bounce" },
				{ level: 10, effect: "stun" },
			],
			numbers: {
				power: { from: 0.9, to: 1.65 },
				mana: { from: 5.5, to: 8 },
				cooldown: { from: 0.95, to: 0.75 },
				chant: 0,
				bite: 0.5,
				range: 170,
			},
			bolt: { speed: 230, radius: 7, count: 1, spread: 0 },
			stun: 0.5,
		},
		boom: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "push" },
				{ level: 20, effect: "multiply" },
			],
			numbers: {
				power: { from: 2.5, to: 4.5 },
				mana: { from: 17, to: 22 },
				cooldown: { from: 5.5, to: 4.2 },
				chant: 0,
				bite: 0.6,
				range: 0,
			},
			stun: 1.2,
		},
		resonance: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 2.2, to: 4.2 },
				mana: { from: 34, to: 41 },
				cooldown: { from: 19, to: 14 },
				chant: 1.1,
				bite: 0.5,
				range: 110,
			},
			stun: 0.7,
		},
		"celestial-llama": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "slow" },
				{ level: 20, effect: "endure" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.9, to: 2.3 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 40, to: 34 },
				chant: 1.5,
				bite: 0.7,
				range: 80,
			},
		},
	},
	zones: ["resonance"],
	falls: ["boom"],
	shapes: { BOOM, ECHO, RESONANCE },
	foe: [
		{ kind: "shoot", shot: "wave", speed: 175, power: 0.85, cooldown: 2.4 },
		{
			kind: "slam",
			mark: "slam",
			at: "self",
			shape: "ring",
			windup: 0.95,
			radius: 18,
			count: 6,
			gap: 0,
			apart: 30,
			cooldown: 6,
		},
	],
});
