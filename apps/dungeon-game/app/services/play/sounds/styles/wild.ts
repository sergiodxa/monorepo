/**
 * What the monsters of no stratum sound like: a signal and an attack for each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WILD_SPECIES } from "~/app/services/game/styles/wild/species";

import type { Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const wild = {
	"mimic-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 5, 0.3, 0.5, 1500 + v * 60, v),
			{ instrument: clang(0.06, 0.3), pitch: 70 + v, at: 0.12 },
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.18,
					gain: 0.6,
					from: 6,
					time: 0.1,
					cutoff: 600,
				}),
				pitch: 44 + v,
				at: 0.2,
			},
		],
		loudness: -13.5,
	}),
	"mimic-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.09, 0.9, 10), pitch: 46 + v },
			burst(0, 0.08, 0.9, 1800, 600),
			{ instrument: clang(0.1, 0.5), pitch: 60 + v, at: 0.03 },
		],
		loudness: -11.5,
	}),
	"wandering-eye-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.35, decay: 0.3, gain: 0.5, from: -9, time: 0.6, cutoff: 1500 }),
				pitch: 62 + v,
			},
			{ instrument: bell(0.3, 0.3), pitch: 86 + v, at: 0.4 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -13.5,
	}),
	"wandering-eye-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.2, gain: 0.8, cutoff: 3200, opens: 2600 }),
			{ instrument: bell(0.25, 0.6), pitch: 93 + v },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11.5,
	}),
	"gel-cube-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.3, gain: 0.6, from: -7, time: 0.5, cutoff: 420 }),
				pitch: 40 + v,
			},
			{ instrument: thump(0.08, 0.4, 14), pitch: 62 + v, at: 0.2 },
			{ instrument: thump(0.07, 0.4, 14), pitch: 67 + v, at: 0.36 },
		],
		loudness: -13.5,
	}),
	"gel-cube-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.22, 1, 9), pitch: 38 + v },
			burst(0.02, 0.16, 0.7, 900, 260),
			{ instrument: thump(0.1, 0.5, 14), pitch: 58 + v, at: 0.12 },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof WILD_SPECIES)[number]>;
