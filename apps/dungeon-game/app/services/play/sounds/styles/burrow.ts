/**
 * What the Burrow sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BURROW_SPECIES } from "~/app/services/game/styles/burrow/species";

import type { Recipe } from "../recipe";

import { crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const burrow = {
	"burrow-cracks": (v: number): Recipe => ({
		blips: [
			...crackle(0, 9, 0.4, 0.6, 700 + v * 40, v),
			{ instrument: thump(0.3, 0.5, 6), pitch: 30 + v, at: 0.1 },
		],
		loudness: -15,
	}),
	"rat-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.01, decay: 0.07, gain: 0.5, from: 5, time: 0.05 }),
				pitch: 88 + v,
			},
			{
				instrument: cry({ attack: 0.01, decay: 0.06, gain: 0.5, from: 4, time: 0.04 }),
				pitch: 91 + v,
				at: 0.16,
			},
			{
				instrument: cry({ attack: 0.01, decay: 0.08, gain: 0.5, from: 6, time: 0.05 }),
				pitch: 89 + v,
				at: 0.3,
			},
		],
		loudness: -13.5,
	}),
	"rat-attack": (v: number): Recipe => ({
		blips: [
			...crackle(0, 6, 0.2, 0.5, 2400 + v * 60, v),
			{
				instrument: cry({ attack: 0.01, decay: 0.09, gain: 0.7, from: 8, time: 0.06 }),
				pitch: 86 + v,
				at: 0.04,
			},
		],
		loudness: -11.5,
	}),
	"giant-rat-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.2,
					gain: 0.6,
					from: 4,
					time: 0.15,
					cutoff: 900,
				}),
				pitch: 58 + v,
			},
			{
				instrument: cry({ attack: 0.01, decay: 0.12, gain: 0.4, from: 5, time: 0.06 }),
				pitch: 78 + v,
				at: 0.12,
			},
		],
		loudness: -13.5,
	}),
	"giant-rat-attack": (v: number): Recipe => ({
		blips: [
			...crackle(0, 5, 0.14, 0.6, 1700 + v * 60, v),
			{ instrument: thump(0.09, 0.6, 8), pitch: 46 + v },
		],
		loudness: -11.5,
	}),
	"kobold-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.12,
					gain: 0.6,
					from: -3,
					time: 0.08,
					cutoff: 1100,
				}),
				pitch: 67 + v,
			},
			{
				instrument: cry({ attack: 0.02, decay: 0.14, gain: 0.6, from: 4, time: 0.1, cutoff: 1200 }),
				pitch: 72 + v,
				at: 0.24,
			},
		],
		loudness: -13.5,
	}),
	"kobold-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.12, gain: 0.8, cutoff: 1800, opens: 2200 }),
			{
				instrument: cry({ attack: 0.01, decay: 0.1, gain: 0.5, from: 6, time: 0.06 }),
				pitch: 70 + v,
				at: 0.08,
			},
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof BURROW_SPECIES)[number]>;
