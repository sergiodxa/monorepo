/**
 * What the Orc Fortress sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FORTRESS_SPECIES } from "~/app/services/game/styles/fortress/species";

import type { Recipe } from "../recipe";

import { burst, clang, crackle, growl, rush, thump } from "../recipe";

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
	"fortress-topple": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.3, 0.8), pitch: 50 + v },
			{ instrument: clang(0.2, 0.5), pitch: 57 + v, at: 0.12 },
			burst(0.04, 0.16, 0.8, 700, 0),
			...crackle(0.1, 8, 0.4, 0.5, 1800, v),
		],
		loudness: -12,
	}),
	"fortress-embers": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.4, gain: 0.9, cutoff: 900, opens: 1400 }),
			...crackle(0.05, 14, 0.6, 0.5, 2600, v),
		],
		loudness: -12.5,
	}),
	"orc-crossbow-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.05, 0.4), pitch: 74 + v },
			{ instrument: clang(0.05, 0.4), pitch: 74 + v, at: 0.18 },
			{ instrument: clang(0.05, 0.4), pitch: 75 + v, at: 0.36 },
			{ instrument: clang(0.06, 0.5), pitch: 77 + v, at: 0.54 },
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.2,
					gain: 0.5,
					from: -3,
					time: 0.15,
					cutoff: 420,
				}),
				pitch: 42 + v,
				at: 0.6,
			},
		],
		loudness: -14,
	}),
	"orc-crossbow-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.1, 0.9, 14), pitch: 52 + v },
			{ instrument: clang(0.08, 0.4), pitch: 70 + v, at: 0.01 },
			rush(0.02, { attack: 0.01, decay: 0.2, gain: 0.9, cutoff: 3000, opens: -1600 }),
		],
		loudness: -11.5,
	}),
	"ogre-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.16,
					decay: 0.5,
					gain: 0.9,
					from: -5,
					time: 0.4,
					cutoff: 340,
				}),
				pitch: 31 + v,
			},
			burst(0.3, 0.2, 0.4, 380, 0),
		],
		loudness: -12.5,
	}),
	"ogre-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 10), pitch: 26 + v },
			burst(0, 0.3, 1, 420, 300),
			...crackle(0.06, 9, 0.5, 0.6, 900, v),
		],
		loudness: -10.5,
	}),
	"common-cyclops-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.1, decay: 0.4, gain: 0.8, from: 4, time: 0.3, cutoff: 400 }),
				pitch: 35 + v,
			},
			...crackle(0, 8, 0.5, 0.7, 700, v),
		],
		loudness: -12.5,
	}),
	"common-cyclops-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 1, 9), pitch: 30 + v },
			burst(0.02, 0.24, 0.9, 560, 200),
			...crackle(0.08, 6, 0.3, 0.5, 1100, v),
		],
		loudness: -11,
	}),
} as const satisfies Recipes<(typeof FORTRESS_SPECIES)[number]>;
