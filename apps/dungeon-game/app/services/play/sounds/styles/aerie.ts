/**
 * What the Harpies' Nest sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AERIE_SPECIES } from "~/app/services/game/styles/aerie/species";

import type { Recipe } from "../recipe";

import { burst, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const aerie = {
	"aerie-whistle": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.4, decay: 0.6, gain: 0.35, from: -7, time: 0.9, cutoff: 3000 }),
				pitch: 86 + v,
				at: 0,
			},
			rush(0, { attack: 0.6, decay: 0.5, gain: 0.7, cutoff: 2600, opens: 1200, resonance: 0.9 }),
		],
		loudness: -16,
	}),
	"aerie-gust": (_v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.18, decay: 1.2, gain: 1, cutoff: 700, opens: 1500, resonance: 0.6 }),
			rush(0.1, { attack: 0.3, decay: 1, gain: 0.6, cutoff: 1800, opens: 900, resonance: 0.7 }),
		],
		loudness: -12,
	}),
	"harpy-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.14,
					gain: 0.6,
					from: -5,
					time: 0.09,
					cutoff: 2600,
				}),
				pitch: 79 + v,
				at: 0,
			},
			{
				instrument: cry({ attack: 0.02, decay: 0.2, gain: 0.6, from: -4, time: 0.1, cutoff: 2800 }),
				pitch: 83 + v,
				at: 0.16,
			},
		],
		loudness: -13.5,
	}),
	"harpy-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.14, gain: 0.8, cutoff: 2400, opens: 2600, resonance: 0.4 }),
			{
				instrument: cry({ attack: 0.01, decay: 0.2, gain: 0.6, from: 7, time: 0.16, cutoff: 3200 }),
				pitch: 86 + v,
				at: 0.02,
			},
			rush(0.08, {
				attack: 0.01,
				decay: 0.12,
				gain: 0.6,
				cutoff: 2000,
				opens: 2400,
				resonance: 0.4,
			}),
		],
		loudness: -11.5,
	}),
	"griffin-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.04,
					decay: 0.26,
					gain: 0.7,
					from: -4,
					time: 0.16,
					cutoff: 900,
				}),
				pitch: 53 + v,
				at: 0,
			},
			{
				instrument: cry({ attack: 0.03, decay: 0.26, gain: 0.5, from: 5, time: 0.2, cutoff: 2000 }),
				pitch: 76 + v,
				at: 0.08,
			},
		],
		loudness: -13.5,
	}),
	"griffin-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.36, gain: 1, cutoff: 800, opens: 2200, resonance: 0.5 }),
			{ instrument: thump(0.18, 0.7, 8), pitch: 38 + v, at: 0.02 },
			{
				instrument: cry({ attack: 0.01, decay: 0.22, gain: 0.4, from: 6, time: 0.2, cutoff: 2400 }),
				pitch: 80 + v,
				at: 0.04,
			},
		],
		loudness: -11,
	}),
	"feathered-bear-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.12,
					decay: 0.34,
					gain: 0.9,
					from: -3,
					time: 0.3,
					cutoff: 460,
				}),
				pitch: 37 + v,
				at: 0,
			},
			{
				instrument: cry({ attack: 0.03, decay: 0.12, gain: 0.35, from: 2, time: 0.1, cutoff: 700 }),
				pitch: 57 + v,
				at: 0,
			},
			{
				instrument: cry({ attack: 0.03, decay: 0.12, gain: 0.35, from: 2, time: 0.1, cutoff: 700 }),
				pitch: 57 + v,
				at: 0.2,
			},
		],
		loudness: -13.5,
	}),
	"feathered-bear-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.24, 1, 10), pitch: 31 + v, at: 0 },
			{
				instrument: growl({
					attack: 0.02,
					decay: 0.26,
					gain: 0.7,
					from: 3,
					time: 0.2,
					cutoff: 620,
				}),
				pitch: 41 + v,
				at: 0,
			},
			burst(0, 0.1, 0.8, 900, 500),
		],
		loudness: -11,
	}),
} as const satisfies Recipes<(typeof AERIE_SPECIES)[number]>;
