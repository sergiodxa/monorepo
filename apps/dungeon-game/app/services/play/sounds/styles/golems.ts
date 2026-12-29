/**
 * What the golems besides the one of stone sound like: wet earth, a furnace under plates, and glass.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GOLEMS_SPECIES } from "~/app/services/game/styles/golems/species";

import type { Recipe } from "../recipe";

import { bell, burst, clang, crackle, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const golems = {
	"mud-golem-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.25,
					decay: 0.25,
					gain: 0.6,
					from: -4,
					time: 0.4,
					cutoff: 300,
				}),
				pitch: 31 + v,
			},
			{ instrument: thump(0.09, 0.6, 10), pitch: 48 + v, at: 0.1 },
			{ instrument: thump(0.09, 0.6, 10), pitch: 53 + v, at: 0.32 },
		],
		loudness: -13.5,
	}),
	"mud-golem-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.9, 9), pitch: 36 + v },
			burst(0, 0.16, 0.9, 380, 300),
			rush(0.04, { attack: 0.01, decay: 0.2, gain: 0.6, cutoff: 800, opens: -500 }),
		],
		loudness: -11.5,
	}),
	"iron-golem-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.12, 0.5), pitch: 50 + v },
			{ instrument: clang(0.1, 0.4), pitch: 54 + v, at: 0.24 },
			rush(0.1, { attack: 0.4, decay: 0.25, gain: 0.6, cutoff: 2600, opens: 1400 }),
			{
				instrument: growl({ attack: 0.3, decay: 0.3, gain: 0.5, from: -3, time: 0.4, cutoff: 260 }),
				pitch: 28 + v,
			},
		],
		loudness: -12.5,
	}),
	"iron-golem-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 14), pitch: 28 + v },
			{ instrument: clang(0.3, 0.7), pitch: 45 + v },
			burst(0, 0.2, 0.9, 520, 1300),
		],
		loudness: -10,
	}),
	"crystal-golem-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.3, 0.5), pitch: 74 + v },
			{ instrument: bell(0.3, 0.5), pitch: 81 + v, at: 0.14 },
			{ instrument: bell(0.4, 0.5), pitch: 86 + v, at: 0.28 },
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -14,
	}),
	"crystal-golem-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.2, 0.7), pitch: 88 + v },
			{ instrument: thump(0.12, 0.5, 8), pitch: 47 + v },
			...crackle(0, 9, 0.3, 0.6, 4800, v),
		],
		loudness: -12,
	}),
} as const satisfies Recipes<(typeof GOLEMS_SPECIES)[number]>;
