/**
 * Fire: it burns whoever it touches, explodes and stays on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { WALL, METEOR } from "./balance";

/** The branch of fire. */
export const FIRE = branch({
	damage: "fire",
	spells: {
		fireball: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "burn" },
				{ level: 10, effect: "explode" },
			],
			numbers: {
				power: { from: 2, to: 3.6 },
				mana: { from: 10, to: 15 },
				cooldown: { from: 1.3, to: 0.85 },
				chant: 0,
				bite: 1,
				range: 190,
			},
			bolt: { speed: 175, radius: 4, count: 1, spread: 0 },
		},
		"wall-of-flames": {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "burn" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "push" },
			],
			numbers: {
				power: { from: 1.8, to: 4.4 },
				mana: { from: 22, to: 28.5 },
				cooldown: { from: 8, to: 5.5 },
				chant: 0,
				bite: 0.5,
				range: 90,
			},
		},
		meteor: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "burn" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "area" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 5, to: 13 },
				mana: { from: 38, to: 45.5 },
				cooldown: { from: 16, to: 10 },
				chant: 1.4,
				bite: 2,
				range: 130,
			},
			stun: 1.4,
		},
		"fire-elemental": {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "burn" },
				{ level: 10, effect: "endure" },
				{ level: 20, effect: "area" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 1.6, to: 1.85 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 40, to: 34 },
				chant: 1.5,
				bite: 1.2,
				range: 80,
			},
		},
	},
	zones: ["wall", "fire"],
	falls: ["meteor"],
	shapes: { WALL, METEOR },
	foe: [
		{
			kind: "shoot",
			shot: "fire",
			speed: 165,
			cooldown: 2.5,
			effects: { burn: 2 },
		},
		{
			kind: "slam",
			mark: "fire",
			at: "self",
			shape: "line",
			windup: 0.95,
			radius: 15,
			count: 6,
			gap: 0.09,
			apart: 27,
			lasts: 1.4,
			cooldown: 6,
			effects: { burn: 2 },
		},
	],
});
