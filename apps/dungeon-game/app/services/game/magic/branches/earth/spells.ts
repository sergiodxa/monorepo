/**
 * Earth: heavy blows from close, and a giant of stone who takes the ones meant for the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { CRACKS, EARTHQUAKE, SPLINTERS, SPIKES } from "./balance";

/** The branch of earth. */
export const EARTH = branch({
	damage: "earth",
	spells: {
		rock: {
			rank: "basic",
			improvements: [
				{ level: 5, effect: "stun" },
				{ level: 10, effect: "explode" },
			],
			numbers: {
				power: { from: 2.4, to: 4.2 },
				mana: { from: 11, to: 16.5 },
				cooldown: { from: 1.5, to: 1 },
				chant: 0,
				bite: 1,
				range: 140,
			},
			bolt: { speed: 150, radius: 6, count: 1, spread: 0 },
			explosion: SPLINTERS,
			stun: 0.8,
		},
		spikes: {
			rank: "advanced",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "push" },
			],
			numbers: {
				power: { from: 3, to: 6.6 },
				mana: { from: 19, to: 24.5 },
				cooldown: { from: 4.8, to: 3.1 },
				chant: 0,
				bite: 1.5,
				range: 100,
			},
		},
		earthquake: {
			rank: "superior",
			improvements: [
				{ level: 5, effect: "slow" },
				{ level: 10, effect: "reach" },
				{ level: 20, effect: "stun" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 3, to: 7.6 },
				mana: { from: 38, to: 45.5 },
				cooldown: { from: 17, to: 11 },
				chant: 1.4,
				bite: 0.8,
				range: 0,
			},
			stun: 1,
		},
		golem: {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "area" },
				{ level: 35, effect: "explode" },
			],
			numbers: {
				power: { from: 2.4, to: 2.9 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 1.5,
				range: 80,
			},
		},
	},
	zones: ["quake", "crack"],
	falls: ["spike"],
	shapes: { CRACKS, EARTHQUAKE, SPLINTERS, SPIKES },
	foe: [
		{
			kind: "shoot",
			shot: "stone",
			speed: 150,
			power: 1.2,
			cooldown: 2.5,
		},
		{
			kind: "slam",
			mark: "rubble",
			at: "self",
			shape: "line",
			windup: 0.95,
			radius: 17,
			count: 5,
			gap: 0.12,
			apart: 30,
			cooldown: 6,
		},
	],
});
