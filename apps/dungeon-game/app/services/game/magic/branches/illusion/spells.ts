/**
 * The branch of illusion: a decoy for the foes to strike, a while unseen, foes that fight each other, and a
 * double of the character. It deceives more than it hits, so its power is what the deceived ones do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { CONFUSION, VEIL } from "./balance";

/** The branch of illusion. */
export const ILLUSION = branch({
	damage: "light",
	object: "mask",
	spells: {
		decoy: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "explode" },
			],
			numbers: {
				power: { from: 2.5, to: 4.4 },
				mana: { from: 12, to: 15 },
				cooldown: { from: 11, to: 9 },
				chant: 0,
				bite: 0.8,
				range: 90,
			},
		},
		invisibility: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "explode" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "endure" },
			],
			numbers: {
				power: { from: 4, to: 9 },
				mana: { from: 20, to: 25 },
				cooldown: { from: 13, to: 9 },
				chant: 0,
				bite: 1,
				range: 0,
			},
		},
		confusion: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 2, to: 5 },
				mana: { from: 38, to: 46 },
				cooldown: { from: 18, to: 12 },
				chant: 1.4,
				bite: 1,
				range: 150,
			},
		},
		double: {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "reflect" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 1.7, to: 2.05 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 1.2,
				range: 80,
			},
		},
	},
	zones: ["confusion"],
	falls: [],
	shapes: { VEIL, CONFUSION },
	foe: [
		{
			kind: "shoot",
			shot: "dart",
			speed: 185,
			count: 2,
			spread: 0.5,
			power: 0.9,
			cooldown: 2.4,
		},
		{
			kind: "slam",
			mark: "shock",
			at: "hero",
			shape: "ring",
			windup: 1,
			radius: 17,
			count: 4,
			gap: 0.12,
			apart: 30,
			cooldown: 6,
		},
	],
});
