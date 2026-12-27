/**
 * What the lair sounds like: the roar of the Berserker, the weight of the Ice Giant and what it throws, and the Ravens,
 * who caw before each of them dives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LAIR_SPECIES } from "~/app/services/game/styles/lair/species";

import type { Recipe } from "../recipe";

import { burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const lair = {
	"berserker-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.34,
					gain: 0.8,
					from: -6,
					time: 0.16,
					cutoff: 900,
				}),
				pitch: 48 + v,
			},
		],
		loudness: -13,
	}),
	"berserker-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.14, gain: 0.9, cutoff: 800, opens: 2200 }),
			{
				instrument: growl({ attack: 0.01, decay: 0.16, gain: 0.5, from: 4, cutoff: 1100 }),
				pitch: 53 + v,
			},
			{ instrument: clang(0.08, 0.3), pitch: 60 + v, at: 0.12 },
		],
		loudness: -11.5,
	}),
	"ice-giant-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.25,
					decay: 0.4,
					gain: 0.8,
					from: -5,
					time: 0.4,
					cutoff: 300,
				}),
				pitch: 28 + v,
			},
			...crackle(0.1, 9, 0.6, 0.45, 2400 + v * 150, v),
		],
		loudness: -13,
	}),
	"ice-giant-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.34, 1, 14), pitch: 29 + v },
			burst(0, 0.2, 0.9, 900, 700),
			...crackle(0.06, 10, 0.4, 0.45, 3600, v),
		],
		loudness: -11,
	}),
	"raven-signal": (v: number): Recipe => ({
		blips: [0, 0.2].map((at) => ({
			instrument: growl({ attack: 0.01, decay: 0.13, gain: 0.7, from: 5, time: 0.1, cutoff: 2600 }),
			pitch: 69 + v,
			at,
		})),
		loudness: -14.5,
	}),
	"raven-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.2, gain: 0.8, cutoff: 1500, opens: 2000 }),
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.12,
					gain: 0.35,
					from: 6,
					time: 0.1,
					cutoff: 2800,
				}),
				pitch: 74 + v,
				at: 0.03,
			},
		],
		loudness: -13,
	}),
} as const satisfies Recipes<(typeof LAIR_SPECIES)[number]>;
