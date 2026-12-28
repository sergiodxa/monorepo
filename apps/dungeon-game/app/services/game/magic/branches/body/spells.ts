/**
 * The body: magic for whoever fights up close, as strong as the weapon in their hands and better still with bare
 * fists or a pair of cestus. It throws a blow far away, hardens the skin, quickens the arms and calls Castor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { branch } from "../../branch";

import { FRENZY, JAB, SKIN } from "./balance";

/** The branch of the body. */
export const BODY = branch({
	damage: "blunt",
	isWielded: true,
	fists: 1.2,
	spells: {
		"far-fist": {
			rank: "basic",
			damage: "blunt",
			improvements: [
				{ level: 5, effect: "push" },
				{ level: 10, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.5, to: 2.3 },
				mana: { from: 6, to: 8 },
				cooldown: { from: 1, to: 0.8 },
				chant: 0,
				bite: 0.6,
				range: 190,
			},
			bolt: { speed: 330, radius: 5, count: 1, spread: 0 },
			push: { plain: 90, strong: 230 },
		},
		"hard-skin": {
			rank: "advanced",
			damage: "blunt",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "stamina" },
				{ level: 20, effect: "stun" },
			],
			numbers: {
				power: { from: 1, to: 1.4 },
				mana: { from: 18, to: 22 },
				cooldown: { from: 24, to: 19 },
				chant: 0,
				bite: 0,
				range: 0,
			},
			stun: 0.9,
		},
		frenzy: {
			rank: "superior",
			damage: "blunt",
			improvements: [
				{ level: 5, effect: "endure" },
				{ level: 10, effect: "stun" },
				{ level: 20, effect: "reach" },
				{ level: 35, effect: "area" },
			],
			numbers: {
				power: { from: 1.1, to: 1.4 },
				mana: { from: 32, to: 38 },
				cooldown: { from: 24, to: 19 },
				chant: 0.9,
				bite: 0.15,
				range: 0,
			},
			stun: 0.7,
		},
		castor: {
			rank: "ancestral",
			improvements: [
				{ level: 5, effect: "stun" },
				{ level: 10, effect: "chase" },
				{ level: 20, effect: "endure" },
				{ level: 35, effect: "multiply" },
			],
			numbers: {
				power: { from: 1.9, to: 2.4 },
				mana: { from: 40, to: 44 },
				cooldown: { from: 42, to: 36 },
				chant: 1.5,
				bite: 0.7,
				range: 80,
			},
		},
	},
	zones: ["jab"],
	falls: [],
	shapes: { FRENZY, JAB, SKIN },
	foe: [
		{ kind: "shoot", shot: "fist", speed: 200, power: 1.25, cooldown: 2.4 },
		{
			kind: "slam",
			mark: "slam",
			at: "self",
			shape: "line",
			windup: 0.9,
			radius: 18,
			count: 4,
			gap: 0.12,
			apart: 26,
			cooldown: 6,
		},
	],
});
