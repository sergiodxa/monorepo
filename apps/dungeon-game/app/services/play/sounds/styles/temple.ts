/**
 * What the Sunken Temple sounds like: its floodgate and the water behind it, and its three monsters. The Mummy
 * moans through linen, the Mosaic Guard clicks as stones that meet, and the Tide Priest blows a shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TEMPLE_SPECIES } from "~/app/services/game/styles/temple/species";

import type { Recipe } from "../recipe";

import { burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const temple = {
	"temple-creak": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.3,
					gain: 0.7,
					from: -4,
					time: 0.3,
					cutoff: 700,
				}),
				pitch: 45 + v,
			},
			{ instrument: clang(0.2, 0.4), pitch: 57 + v, at: 0.18 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -14,
	}),
	"temple-flood": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 0.9, 10), pitch: 31 + v },
			rush(0, { attack: 0.05, decay: 1.5, gain: 0.9, cutoff: 1500, opens: 600, resonance: 0.3 }),
			rush(0.2, { attack: 0.3, decay: 1.2, gain: 0.5, cutoff: 3600, resonance: 0.2 }),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.25 }],
		loudness: -11,
	}),
	"temple-drain": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.1, decay: 0.9, gain: 0.7, cutoff: 1400, resonance: 0.5 }),
			...[0.3, 0.5, 0.64, 0.74].map((at, index) => ({
				instrument: cry({ attack: 0.01, decay: 0.09, gain: 0.5, from: -9, time: 0.08 }),
				pitch: 55 + v + index * 2,
				at,
			})),
		],
		loudness: -15,
	}),
	"mummy-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.36, gain: 0.8, from: 4, time: 0.5, cutoff: 420 }),
				pitch: 40 + v,
			},
			rush(0.1, { attack: 0.2, decay: 0.3, gain: 0.35, cutoff: 2600, resonance: 0.2 }),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -13.5,
	}),
	"mummy-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.8, cutoff: 1800, opens: 2600 }),
			burst(0.16, 0.07, 0.8, 2400, 0),
			{ instrument: thump(0.12, 0.6, 7), pitch: 38 + v, at: 0.16 },
		],
		loudness: -11.5,
	}),
	"mosaic-guard-signal": (v: number): Recipe => ({
		blips: [
			...Array.from({ length: 8 }, (_, index) => ({
				instrument: clang(0.04, 0.4),
				pitch: 74 + v + ((index * 5) % 9),
				at: 0.34 * (1 - (1 - index / 8) ** 2),
			})),
			{ instrument: thump(0.12, 0.6, 5), pitch: 41 + v, at: 0.36 },
		],
		loudness: -14,
	}),
	"mosaic-guard-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.1, gain: 0.6, cutoff: 2200, opens: 1600 }),
			{ instrument: clang(0.1, 0.6), pitch: 67 + v, at: 0.1 },
			...crackle(0.12, 7, 0.24, 0.5, 3200, v),
		],
		loudness: -11.5,
	}),
	"tide-priest-signal": (v: number): Recipe => ({
		blips: [0, 7].map((over, index) => ({
			instrument: cry({ attack: 0.16, decay: 0.34, gain: 0.55, from: -3, time: 0.2, cutoff: 1100 }),
			pitch: 50 + v + over,
			at: index * 0.06,
		})),
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -13.5,
	}),
	"tide-priest-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.12, decay: 0.7, gain: 0.9, cutoff: 900, opens: 2200, resonance: 0.35 }),
			{ instrument: thump(0.2, 0.6, 6), pitch: 34 + v, at: 0.1 },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof TEMPLE_SPECIES)[number]>;
