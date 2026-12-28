/**
 * What the monsters of the caves sound like: a signal and an attack for each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CAVES_SPECIES } from "~/app/services/game/styles/caves/species";

import type { Recipe } from "../recipe";

import { burst, crackle, cry, rush } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const caves = {
	"goblin-mage-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 9, 0.6, 0.5, 1800 + v * 60, v),
			{
				instrument: cry({ attack: 0.1, decay: 0.3, gain: 0.35, from: 7, time: 0.4, cutoff: 1200 }),
				pitch: 70 + v,
				at: 0.1,
			},
		],
		loudness: -13.5,
	}),
	"goblin-mage-attack": (_v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.04, decay: 0.3, gain: 0.9, cutoff: 900, opens: 2000 }),
			burst(0.02, 0.16, 0.6, 1400, 500),
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof CAVES_SPECIES)[number]>;
