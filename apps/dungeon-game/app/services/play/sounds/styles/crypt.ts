/**
 * What the crypt sounds like: ice that creaks inside the armor of the Frozen Knight, the edge of the Haunted Sword as it
 * turns, and the Banshee, who draws her breath before a scream that fills the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CRYPT_SPECIES } from "~/app/services/game/styles/crypt/species";

import type { Recipe } from "../recipe";

import { clang, crackle, cry, rush } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const crypt = {
	"frozen-knight-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 7, 0.35, 0.5, 3200 + v * 200, v),
			{ instrument: clang(0.16, 0.5), pitch: 58 + v, at: 0.2 },
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -14,
	}),
	"frozen-knight-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.14, gain: 0.8, cutoff: 1000, opens: 2400 }),
			{ instrument: clang(0.18, 0.6), pitch: 62 + v, at: 0.12 },
			...crackle(0.14, 5, 0.2, 0.35, 4200, v),
		],
		loudness: -11.5,
	}),
	"haunted-sword-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.4, 0.45), pitch: 88 + v },
			{
				instrument: cry({ attack: 0.2, decay: 0.3, gain: 0.35, from: -5, time: 0.4, cutoff: 2600 }),
				pitch: 88 + v,
				at: 0.08,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -14.5,
	}),
	"haunted-sword-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.26, gain: 0.8, cutoff: 2200, opens: 3600 }),
			{ instrument: clang(0.1, 0.25), pitch: 92 + v, at: 0.04 },
		],
		loudness: -12.5,
	}),
	"banshee-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.5, decay: 0.12, gain: 0.7, cutoff: 1400, opens: 1600 }),
			{
				instrument: cry({ attack: 0.4, decay: 0.2, gain: 0.35, from: -9, time: 0.5, cutoff: 1100 }),
				pitch: 72 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -14,
	}),
	"banshee-attack": (v: number): Recipe => ({
		blips: [0, 1, 7].map((shift) => ({
			instrument: cry({
				attack: 0.04,
				decay: 0.95,
				gain: 0.4,
				from: -8,
				time: 0.16,
				cutoff: 2600,
			}),
			pitch: 83 + v + shift,
		})),
		effects: [{ type: "reverb", size: 0.9, mix: 0.45 }],
		loudness: -12.5,
	}),
} as const satisfies Recipes<(typeof CRYPT_SPECIES)[number]>;
