/**
 * What the Orc Fortress sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FORTRESS_SPECIES } from "~/app/services/game/styles/fortress/species";

import type { Recipe } from "../recipe";

import { clang, growl, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const fortress = {
	"orc-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.24,
					gain: 0.8,
					from: -4,
					time: 0.15,
					cutoff: 480,
				}),
				pitch: 40 + v,
			},
			{ instrument: clang(0.1, 0.4), pitch: 62 + v, at: 0.2 },
		],
		loudness: -13.5,
	}),
	"orc-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.9, 8), pitch: 36 + v },
			{ instrument: clang(0.16, 0.7), pitch: 58 + v, at: 0.05 },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof FORTRESS_SPECIES)[number]>;
