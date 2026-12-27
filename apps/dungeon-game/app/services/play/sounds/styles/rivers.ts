/**
 * What the Rivers of Lava sound like: cracks that bubble and spit, and three monsters. The snail grinds its shell, the
 * bird cries over a fire that will not catch, and the snake hisses as water on a stove.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RIVERS_SPECIES } from "~/app/services/game/styles/rivers/species";

import type { Recipe } from "../recipe";

import { burst, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const rivers = {
	"rivers-bubble": (v: number): Recipe => ({
		blips: [0, 0.34, 0.6, 0.98, 1.2, 1.42].map((at, index) => ({
			instrument: cry({ attack: 0.01, decay: 0.07, gain: 0.7, from: -12, time: 0.07, cutoff: 600 }),
			pitch: 46 + v + ((index * 5) % 7),
			at,
		})),
		loudness: -15,
	}),
	"rivers-jet": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.8, 9), pitch: 31 + v },
			rush(0, { attack: 0.04, decay: 0.6, gain: 1, cutoff: 700, opens: 1500 }),
			...crackle(0.2, 14, 1, 0.45, 2300, v),
		],
		loudness: -12,
	}),
	"magma-snail-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.12,
					decay: 0.26,
					gain: 0.7,
					from: 6,
					time: 0.3,
					cutoff: 240,
				}),
				pitch: 36 + v,
			},
			...crackle(0.2, 9, 0.6, 0.6, 1200, v),
		],
		loudness: -13.5,
	}),
	"magma-snail-attack": (v: number): Recipe => ({
		blips: [
			...Array.from({ length: 5 }, (_, index) => ({
				instrument: thump(0.07, 0.6, 5),
				pitch: 38 + v - (index % 2) * 2,
				at: index * 0.16,
			})),
			rush(0, { attack: 0.08, decay: 0.42, gain: 0.8, cutoff: 480, opens: 700 }),
		],
		loudness: -12,
	}),
	"ash-bird-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.04,
					decay: 0.24,
					gain: 0.7,
					from: -8,
					time: 0.16,
					cutoff: 1800,
				}),
				pitch: 76 + v,
			},
			{
				instrument: cry({ attack: 0.03, decay: 0.2, gain: 0.5, from: 4, time: 0.2, cutoff: 1500 }),
				pitch: 71 + v,
				at: 0.4,
			},
		],
		loudness: -13.5,
	}),
	"ash-bird-attack": (v: number): Recipe => ({
		blips: [0, 0.09, 0.18].flatMap((at) => [
			rush(at, { attack: 0.01, decay: 0.12, gain: 0.8, cutoff: 2100, opens: 1600 }),
			...crackle(at + 0.05, 4, 0.2, 0.4, 3800, v),
		]),
		loudness: -12.5,
	}),
	"lava-snake-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.16, decay: 0.42, gain: 0.8, cutoff: 5200, resonance: 0.5 }),
			{
				instrument: growl({ attack: 0.1, decay: 0.2, gain: 0.4, from: -4, time: 0.2, cutoff: 380 }),
				pitch: 43 + v,
			},
		],
		loudness: -14,
	}),
	"lava-snake-attack": (v: number): Recipe => ({
		blips: [
			burst(0, 0.12, 0.9, 1300, 1500),
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.8, cutoff: 3400, opens: -1500 }),
			{ instrument: thump(0.1, 0.6, 8), pitch: 43 + v, at: 0.18 },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof RIVERS_SPECIES)[number]>;
