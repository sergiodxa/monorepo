/**
 * What the monsters of no stratum sound like: a signal and an attack for each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WILD_SPECIES } from "~/app/services/game/styles/wild/species";

import type { Recipe } from "../recipe";

import { burst, clang, crackle, growl, thump } from "../recipe";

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
} as const satisfies Recipes<(typeof WILD_SPECIES)[number]>;
