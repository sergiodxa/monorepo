/**
 * Threads: a needle that goes from one foe to the next, nets that hold, and foes tied to share their wounds.
 * It hurts little by itself and rules where everybody else stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { FATES, SILK, WEB } from "./balance";

/** The branch of threads. */
export const THREADS = branch({
	damage: "slash",
	spells: {
		needle: {
			rank: "basic",
			innate: ["slow"],
			improvements: [
				{ level: 5, effect: "bounce" },
				{ level: 10, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.2, to: 1.55 },
				mana: { from: 9, to: 11 },
				cooldown: { from: 1, to: 0.9 },
				chant: 0,
				bite: 0.6,
				range: 190,
			},
			bolt: { speed: 280, radius: 3, count: 3, spread: 0.24 },
		},
		web: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "reach" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "multiply" },
			],
			numbers: {
				power: { from: 2.4, to: 4.9 },
				mana: { from: 20, to: 26 },
				cooldown: { from: 5.5, to: 4.2 },
				chant: 0,
				bite: 1.1,
				range: 140,
			},
		},
		"tied-fates": {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "multiply" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 3.6, to: 9 },
				mana: { from: 36, to: 43 },
				cooldown: { from: 16, to: 10.5 },
				chant: 1.1,
				bite: 1.5,
				range: 150,
			},
		},
		"giant-spider": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "bounce" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 1.65, to: 1.9 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 40, to: 34 },
				chant: 1.5,
				bite: 1.1,
				range: 80,
			},
		},
	},
	zones: ["web", "fates", "silk"],
	falls: [],
	shapes: { WEB, FATES, SILK },
	foe: [
		{ kind: "shoot", shot: "web", speed: 190, power: 0.9, cooldown: 2.6, effects: { slow: 1.5 } },
		{
			kind: "slam",
			mark: "web",
			at: "hero",
			shape: "ring",
			windup: 1,
			radius: 18,
			count: 5,
			gap: 0.08,
			apart: 36,
			lasts: 1.6,
			cooldown: 6,
			effects: { slow: 1.5 },
		},
	],
});
