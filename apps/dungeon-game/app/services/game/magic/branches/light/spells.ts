/**
 * Light: it looks after the character while it hurts foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { SANCTUARY, HEALING } from "./balance";

/** The branch of light. */
export const LIGHT = branch({
	damage: "light",
	spells: {
		"ray-of-light": {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "stun" },
				{ level: 10, effect: "bounce" },
			],
			numbers: {
				power: { from: 1.5, to: 2.8 },
				mana: { from: 7, to: 10.5 },
				cooldown: { from: 0.9, to: 0.6 },
				chant: 0,
				bite: 0.7,
				range: 200,
			},
			bolt: { speed: 460, radius: 3, count: 1, spread: 0 },
			stun: 0.5,
		},
		sanctuary: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "stamina" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "mana" },
			],
			numbers: {
				power: { from: 1.3, to: 3.2 },
				mana: { from: 23, to: 30 },
				cooldown: { from: 9.5, to: 6.5 },
				chant: 0,
				bite: 0.34,
				range: 0,
			},
		},
		healing: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "stun" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "stamina" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 4, to: 10 },
				mana: { from: 38, to: 45.5 },
				cooldown: { from: 18, to: 12 },
				chant: 1.5,
				bite: 1.5,
				range: 0,
			},
			stun: 1.2,
		},
		"light-elemental": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "stamina" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "mana" },
				{ level: 35, effect: "stun" },
			],
			numbers: {
				power: { from: 0.7, to: 0.85 },
				mana: { from: 38, to: 42 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 0.6,
				range: 80,
			},
		},
	},
	zones: ["sanctuary"],
	falls: [],
	shapes: { SANCTUARY, HEALING },
	foe: [
		{
			kind: "shoot",
			shot: "ray",
			speed: 280,
			windup: 0.85,
			cooldown: 2.8,
		},
		{
			kind: "slam",
			mark: "burst",
			at: "self",
			shape: "ring",
			windup: 0.95,
			radius: 19,
			count: 8,
			gap: 0,
			apart: 44,
			cooldown: 6,
		},
	],
});
