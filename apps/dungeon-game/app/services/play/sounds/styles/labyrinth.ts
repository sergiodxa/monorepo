/**
 * What the Labyrinth sounds like: the Young Bull paws and snorts before it bellows, the Bull Devotee breathes inside
 * a mask before the axe falls, and the Gargoyle is stone that moves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LABYRINTH_SPECIES } from "~/app/services/game/styles/labyrinth/species";

import type { Recipe } from "../recipe";

import { burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const labyrinth = {
	"young-bull-signal": (v: number): Recipe => ({
		blips: [
			...[0, 0.36, 0.72].map((at) => ({ instrument: thump(0.1, 0.7, 6), pitch: 40 + v, at })),
			...[0.1, 0.9].map((at) =>
				rush(at, { attack: 0.03, decay: 0.16, gain: 0.7, cutoff: 1500, resonance: 0.5 }),
			),
		],
		loudness: -13,
	}),
	"young-bull-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.04,
					decay: 0.4,
					gain: 0.8,
					from: -4,
					time: 0.2,
					cutoff: 620,
				}),
				pitch: 41 + v,
			},
			...Array.from({ length: 6 }, (_, index) => ({
				instrument: thump(0.07, 0.6, 7),
				pitch: 38 + v + (index % 2) * 3,
				at: 0.1 + index * 0.2,
			})),
		],
		loudness: -11.5,
	}),
	"bull-devotee-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.1, decay: 0.3, gain: 0.7, from: 3, time: 0.3, cutoff: 480 }),
				pitch: 45 + v,
			},
			{ instrument: clang(0.2, 0.35), pitch: 67 + v, at: 0.08 },
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.25 }],
		loudness: -13.5,
	}),
	"bull-devotee-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.16, gain: 0.9, cutoff: 700, opens: 1500 }),
			{ instrument: clang(0.18, 0.6), pitch: 58 + v, at: 0.2 },
			{ instrument: thump(0.16, 0.7, 9), pitch: 35 + v, at: 0.2 },
		],
		loudness: -11.5,
	}),
	"gargoyle-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 9, 0.6, 0.6, 1500 + v * 60, v),
			{
				instrument: cry({
					attack: 0.08,
					decay: 0.24,
					gain: 0.45,
					from: 6,
					time: 0.3,
					cutoff: 1500,
				}),
				pitch: 62 + v,
				at: 0.16,
			},
		],
		loudness: -13.5,
	}),
	"gargoyle-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.04, decay: 0.14, gain: 0.7, cutoff: 1000, opens: 1300 }),
			{ instrument: thump(0.2, 0.9, 10), pitch: 36 + v, at: 0.18 },
			burst(0.18, 0.12, 0.7, 1300, 900),
		],
		loudness: -11,
	}),
	"common-minotaur-signal": (v: number): Recipe => ({
		blips: [
			...[0, 0.3, 0.55].map((at) => ({ instrument: thump(0.12, 0.8, 7), pitch: 34 + v, at })),
			{
				instrument: growl({ attack: 0.1, decay: 0.4, gain: 0.8, from: 4, time: 0.3, cutoff: 460 }),
				pitch: 34 + v,
				at: 0.12,
			},
		],
		loudness: -13,
	}),
	"common-minotaur-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.03,
					decay: 0.4,
					gain: 0.9,
					from: -5,
					time: 0.2,
					cutoff: 700,
				}),
				pitch: 36 + v,
			},
			...Array.from({ length: 4 }, (_, index) => ({
				instrument: thump(0.09, 0.8, 9),
				pitch: 32 + v + (index % 2) * 3,
				at: 0.06 + index * 0.17,
			})),
		],
		loudness: -11,
	}),
} as const satisfies Recipes<(typeof LABYRINTH_SPECIES)[number]>;
