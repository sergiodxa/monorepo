/**
 * What the nest of the Hydra sounds like: its pools and its three monsters. The Hydra Spawn hisses with three
 * throats, the Pufferfish fills up like a bladder, and the Triton blows through its nose and throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { REEF_SPECIES } from "~/app/services/game/styles/reef/species";

import type { Recipe } from "../recipe";

import { burst, clang, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const reef = {
	"reef-bubbles": (v: number): Recipe => ({
		blips: [0, 0.14, 0.24].map((at, index) => ({
			instrument: cry({ attack: 0.01, decay: 0.08, gain: 0.6, from: -10, time: 0.07 }),
			pitch: 50 + v + index * 4,
			at,
		})),
		loudness: -18,
	}),
	"hydra-spawn-signal": (v: number): Recipe => ({
		blips: [0, 0.08, 0.17].flatMap((at, index) => [
			rush(at, {
				attack: 0.05,
				decay: 0.22,
				gain: 0.5,
				cutoff: 4200 + index * 900,
				resonance: 0.3,
			}),
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.2,
					gain: 0.5,
					from: -3,
					time: 0.2,
					cutoff: 900,
				}),
				pitch: 50 + v + index * 4,
				at,
			},
		]),
		loudness: -13.5,
	}),
	"hydra-spawn-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.7, cutoff: 1600, opens: 2200 }),
			...[0.1, 0.17, 0.24].map((at) => burst(at, 0.04, 0.8, 2600, 0)),
			{ instrument: thump(0.12, 0.6, 7), pitch: 42 + v, at: 0.1 },
		],
		loudness: -11.5,
	}),
	"puffer-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.3,
					decay: 0.3,
					gain: 0.6,
					from: -14,
					time: 0.55,
					cutoff: 1500,
				}),
				pitch: 66 + v,
			},
			rush(0, { attack: 0.4, decay: 0.2, gain: 0.35, cutoff: 1800, opens: 1800, resonance: 0.4 }),
		],
		loudness: -14,
	}),
	"puffer-attack": (v: number): Recipe => ({
		blips: [
			burst(0, 0.08, 0.9, 1800, 2400),
			...Array.from({ length: 6 }, (_, index) => ({
				instrument: cry({ attack: 0.005, decay: 0.05, gain: 0.35, from: 6, time: 0.04 }),
				pitch: 82 + v + ((index * 5) % 8),
				at: 0.02 + index * 0.018,
			})),
			rush(0.05, { attack: 0.02, decay: 0.3, gain: 0.4, cutoff: 900, resonance: 0.5 }),
		],
		loudness: -12.5,
	}),
	"triton-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.08, decay: 0.3, gain: 0.8, from: 5, time: 0.3, cutoff: 620 }),
				pitch: 43 + v,
			},
			{ instrument: clang(0.18, 0.35), pitch: 78 + v, at: 0.22 },
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -13.5,
	}),
	"triton-attack": (v: number): Recipe => ({
		blips: [
			...[0, 0.13, 0.26].map((at) =>
				rush(at, { attack: 0.03, decay: 0.09, gain: 0.7, cutoff: 1500, opens: 1800 }),
			),
			{ instrument: clang(0.2, 0.3), pitch: 74 + v },
		],
		loudness: -11.5,
	}),
	"common-hydra-signal": (v: number): Recipe => ({
		blips: [0, 0.12, 0.26].flatMap((at, index) => [
			rush(at, { attack: 0.06, decay: 0.24, gain: 0.5, cutoff: 3200 + index * 700 }),
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.3,
					gain: 0.7,
					from: -4,
					time: 0.3,
					cutoff: 620,
				}),
				pitch: 38 + v + index * 3,
				at,
			},
		]),
		loudness: -13,
	}),
	"common-hydra-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.8, cutoff: 1300, opens: 1900 }),
			burst(0.09, 0.06, 0.9, 2300),
			{ instrument: thump(0.14, 0.8, 8), pitch: 36 + v, at: 0.09 },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof REEF_SPECIES)[number]>;
