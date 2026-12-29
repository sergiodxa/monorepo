/**
 * What the Wild Garden sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GARDEN_SPECIES } from "~/app/services/game/styles/garden/species";

import type { Recipe } from "../recipe";

import { bell, burst, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const garden = {
	"briar-buds": (v: number): Recipe => ({
		blips: [
			...crackle(0, 8, 0.7, 0.5, 1500, v),
			{ instrument: bell(0.16, 0.3), pitch: 79 + v, at: 0.1 },
			{ instrument: bell(0.16, 0.3), pitch: 83 + v, at: 0.4 },
			{ instrument: bell(0.16, 0.3), pitch: 86 + v, at: 0.7 },
		],
		loudness: -16,
	}),
	"briar-thorns": (v: number): Recipe => ({
		blips: [
			...crackle(0, 10, 0.16, 0.8, 2600, v),
			rush(0, { attack: 0.01, decay: 0.16, gain: 0.8, cutoff: 2200, opens: 2600, resonance: 0.4 }),
			{ instrument: thump(0.1, 0.5, 7), pitch: 43 + v, at: 0.02 },
		],
		loudness: -12.5,
	}),
	"snap-plant-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 6, 0.4, 0.45, 1100, v),
			{
				instrument: growl({
					attack: 0.16,
					decay: 0.24,
					gain: 0.5,
					from: -7,
					time: 0.35,
					cutoff: 600,
				}),
				pitch: 52 + v,
				at: 0.04,
			},
		],
		loudness: -13.5,
	}),
	"snap-plant-attack": (v: number): Recipe => ({
		blips: [
			burst(0.02, 0.08, 1, 2400, 1200),
			{ instrument: thump(0.09, 0.8, 12), pitch: 50 + v, at: 0.02 },
			...crackle(0.08, 4, 0.1, 0.4, 1600, v),
		],
		loudness: -11.5,
	}),
	"mandrake-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.3, decay: 0.3, gain: 0.6, from: -9, time: 0.7, cutoff: 1300 }),
				pitch: 62 + v,
				at: 0,
			},
			...crackle(0, 7, 0.4, 0.4, 700, v),
		],
		loudness: -13.5,
	}),
	"mandrake-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.01, decay: 0.5, gain: 0.7, from: 5, time: 0.35, cutoff: 2600 }),
				pitch: 83 + v,
				at: 0,
			},
			{
				instrument: cry({ attack: 0.02, decay: 0.5, gain: 0.6, from: 6, time: 0.4, cutoff: 2400 }),
				pitch: 84.4 + v,
				at: 0.02,
			},
			{
				instrument: growl({
					attack: 0.02,
					decay: 0.4,
					gain: 0.4,
					from: 3,
					time: 0.3,
					cutoff: 1200,
				}),
				pitch: 64 + v,
				at: 0,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -11,
	}),
	"cactus-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 14, 0.6, 0.5, 2100, v),
			{
				instrument: cry({ attack: 0.2, decay: 0.24, gain: 0.3, from: -5, time: 0.5, cutoff: 700 }),
				pitch: 57 + v,
				at: 0.05,
			},
		],
		loudness: -13.5,
	}),
	"cactus-attack": (v: number): Recipe => ({
		blips: [
			...crackle(0, 12, 0.1, 0.8, 4200, v),
			rush(0, { attack: 0.005, decay: 0.14, gain: 0.9, cutoff: 3200, opens: 2600, resonance: 0.4 }),
			{ instrument: thump(0.07, 0.5, 8), pitch: 55 + v, at: 0 },
		],
		loudness: -11.5,
	}),
	"boar-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.03,
					decay: 0.14,
					gain: 0.8,
					from: 3,
					time: 0.1,
					cutoff: 520,
				}),
				pitch: 44 + v,
				at: 0,
			},
			burst(0.18, 0.08, 0.7, 500, 300),
			burst(0.38, 0.08, 0.7, 500, 300),
			{
				instrument: growl({
					attack: 0.04,
					decay: 0.2,
					gain: 0.8,
					from: 4,
					time: 0.15,
					cutoff: 480,
				}),
				pitch: 41 + v,
				at: 0.26,
			},
		],
		loudness: -13.5,
	}),
	"boar-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.08, 0.7, 6), pitch: 35 + v, at: 0.0 },
			{ instrument: thump(0.08, 0.7, 6), pitch: 38 + v, at: 0.1 },
			{ instrument: thump(0.08, 0.7, 6), pitch: 35 + v, at: 0.2 },
			{ instrument: thump(0.08, 0.7, 6), pitch: 38 + v, at: 0.3 },
			{ instrument: thump(0.08, 0.7, 6), pitch: 35 + v, at: 0.4 },
			{
				instrument: growl({
					attack: 0.03,
					decay: 0.34,
					gain: 0.7,
					from: 4,
					time: 0.25,
					cutoff: 620,
				}),
				pitch: 47 + v,
				at: 0,
			},
		],
		loudness: -11,
	}),
} as const satisfies Recipes<(typeof GARDEN_SPECIES)[number]>;
