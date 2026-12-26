/**
 * Wind: it moves foes besides hurting them, the heavy ones less than the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { WHIRLWIND, HURRICANE, GALE } from "./balance";

/** The branch of wind. */
export const WIND = branch({
	damage: "wind",
	sways: true,
	spells: {
		gust: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "pierce" },
			],
			numbers: {
				power: { from: 1.7, to: 3.1 },
				mana: { from: 8, to: 12 },
				cooldown: { from: 1, to: 0.65 },
				chant: 0,
				bite: 1,
				range: 150,
			},
			bolt: { speed: 230, radius: 7, count: 1, spread: 0 },
			push: { plain: 180, strong: 340 },
		},
		whirlwind: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "chase" },
			],
			numbers: {
				power: { from: 1.3, to: 3.2 },
				mana: { from: 22, to: 28.5 },
				cooldown: { from: 8.5, to: 5.5 },
				chant: 0,
				bite: 0.34,
				range: 110,
			},
		},
		hurricane: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "mana" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 2.2, to: 5.6 },
				mana: { from: 38, to: 45.5 },
				cooldown: { from: 17, to: 11 },
				chant: 1.4,
				bite: 0.6,
				range: 0,
			},
			stun: 0.9,
			push: { plain: 240, strong: 380 },
			returns: HURRICANE.returns,
		},
		"air-elemental": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "reflect" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 1.75, to: 2 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 1.2,
				range: 80,
			},
		},
	},
	zones: ["whirlwind", "hurricane", "gale"],
	falls: [],
	shapes: { WHIRLWIND, HURRICANE, GALE },
	foe: [
		{
			kind: "shoot",
			shot: "wind",
			speed: 210,
			count: 2,
			spread: 0.4,
			cooldown: 2.5,
		},
		{
			kind: "slam",
			mark: "slam",
			at: "hero",
			shape: "chase",
			windup: 0.85,
			radius: 22,
			count: 3,
			gap: 0.55,
			cooldown: 6,
		},
	],
});
