/**
 * What the Oni Mountain sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MOUNTAIN_SPECIES } from "~/app/services/game/styles/mountain/species";

import type { Recipe } from "../recipe";

import { burst, crackle, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const mountain = {
	"troll-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.25,
					decay: 0.45,
					gain: 0.9,
					from: -5,
					time: 0.4,
					cutoff: 320,
				}),
				pitch: 29 + v,
			},
			...crackle(0.1, 8, 0.6, 0.4, 700 + v * 60, v),
		],
		loudness: -13.5,
	}),
	"troll-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.2, gain: 0.7, cutoff: 700, opens: 900 }),
			{ instrument: thump(0.32, 1, 12), pitch: 28 + v, at: 0.18 },
			burst(0.18, 0.2, 0.8, 900, 400),
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof MOUNTAIN_SPECIES)[number]>;
