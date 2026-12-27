/**
 * What the Marsh sounds like: its detail, and each of its monsters before it strikes and as it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MARSH_SPECIES } from "~/app/services/game/styles/marsh/species";

import type { Recipe } from "../recipe";

import { bell, buzz, burst, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const marsh = {
	"marsh-swell": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.05, decay: 0.26, gain: 0.5, from: -9, time: 0.3, cutoff: 900 }),
				pitch: 62 + v,
			},
			rush(0, { attack: 0.24, decay: 0.08, gain: 0.5, cutoff: 900, opens: 2600 }),
		],
		loudness: -15,
	}),
	"burst-cap-signal": (v: number): Recipe => ({
		blips: [
			...[0, 0.16, 0.29, 0.39, 0.47].map((at, index) => ({
				instrument: cry({ attack: 0.01, decay: 0.09, gain: 0.55, from: -3, time: 0.05 }),
				pitch: 70 + v + index * 2,
				at,
			})),
			rush(0, { attack: 0.5, decay: 0.1, gain: 0.35, cutoff: 1200, opens: 2400 }),
		],
		loudness: -13.5,
	}),
	"burst-cap-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.12, 0.8, 14), pitch: 45 + v },
			burst(0, 0.22, 0.9, 1500, 1400),
			...crackle(0.05, 7, 0.35, 0.3, 3200, v),
		],
		loudness: -11.5,
	}),
	"toad-signal": (v: number): Recipe => ({
		blips: [0, 0.24].map((at) => ({
			instrument: growl({
				attack: 0.03,
				decay: 0.17,
				gain: 0.8,
				from: -4,
				time: 0.12,
				cutoff: 520,
			}),
			pitch: 38 + v,
			at,
		})),
		loudness: -12.5,
	}),
	"toad-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.005,
					decay: 0.12,
					gain: 0.7,
					from: -14,
					time: 0.09,
					cutoff: 800,
				}),
				pitch: 58 + v,
			},
			{ instrument: thump(0.16, 0.8, 8), pitch: 35 + v, at: 0.07 },
			burst(0.07, 0.08, 0.7, 1300),
		],
		loudness: -11.5,
	}),
	"marsh-witch-signal": (v: number): Recipe => ({
		blips: [
			...[0, 0.11, 0.22, 0.33].map((at, index) => ({
				instrument: buzz({ attack: 0.01, decay: 0.08, gain: 0.4, from: 3, cutoff: 1500 }),
				pitch: 71 + v - index * 2,
				at,
			})),
			...[0.08, 0.27, 0.44].map((at, index) => ({
				instrument: bell(0.07, 0.4),
				pitch: 55 + v + index * 3,
				at,
			})),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.22 }],
		loudness: -14,
	}),
	"marsh-witch-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.14, gain: 0.7, cutoff: 1000, opens: 1700 }),
			...[0.06, 0.13, 0.19].map((at, index) => ({
				instrument: bell(0.08, 0.5),
				pitch: 60 + v + index * 4,
				at,
			})),
		],
		loudness: -12.5,
	}),
} as const satisfies Recipes<(typeof MARSH_SPECIES)[number]>;
