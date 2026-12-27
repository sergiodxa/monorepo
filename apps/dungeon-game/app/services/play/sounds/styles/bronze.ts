/**
 * What the City of Bronze sounds like: slats going round, and three machines. The Automaton ticks before each blow, the
 * hound barks through a pipe, and the owl hoots on two bells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BRONZE_SPECIES } from "~/app/services/game/styles/bronze/species";

import type { Recipe } from "../recipe";

import { bell, burst, clang, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const bronze = {
	"bronze-belt": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.03, 0.4), pitch: 62 + v },
			{ instrument: thump(0.04, 0.4, 3), pitch: 45 + v, at: 0.02 },
			{ instrument: clang(0.03, 0.25), pitch: 59 + v, at: 0.6 },
		],
		loudness: -17,
	}),
	"automaton-signal": (v: number): Recipe => ({
		blips: [
			...[0, 0.24, 0.48].map((at) => ({ instrument: clang(0.03, 0.5), pitch: 84 + v, at })),
			{
				instrument: growl({
					attack: 0.14,
					decay: 0.24,
					gain: 0.5,
					from: -7,
					time: 0.4,
					cutoff: 300,
				}),
				pitch: 38 + v,
			},
		],
		loudness: -13.5,
	}),
	"automaton-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.16, 0.9, 10), pitch: 36 + v },
			{ instrument: clang(0.22, 0.6), pitch: 57 + v },
			burst(0, 0.08, 0.7, 1500),
		],
		loudness: -11,
	}),
	"bronze-hound-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.08,
					decay: 0.24,
					gain: 0.8,
					from: -3,
					time: 0.2,
					cutoff: 520,
				}),
				pitch: 45 + v,
			},
			{ instrument: clang(0.05, 0.3), pitch: 73 + v, at: 0.1 },
			{ instrument: clang(0.05, 0.3), pitch: 75 + v, at: 0.26 },
		],
		loudness: -13.5,
	}),
	"bronze-hound-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.01,
					decay: 0.1,
					gain: 0.9,
					from: 7,
					time: 0.07,
					cutoff: 900,
				}),
				pitch: 55 + v,
			},
			{ instrument: clang(0.12, 0.6), pitch: 69 + v, at: 0.14 },
			rush(0, { attack: 0.02, decay: 0.14, gain: 0.6, cutoff: 1600, opens: 900 }),
		],
		loudness: -12,
	}),
	"bronze-owl-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.24, 0.7), pitch: 69 + v },
			{ instrument: bell(0.4, 0.8), pitch: 65 + v, at: 0.36 },
			{
				instrument: cry({ attack: 0.05, decay: 0.24, gain: 0.5, from: 3, time: 0.2, cutoff: 700 }),
				pitch: 57 + v,
				at: 0.36,
			},
		],
		loudness: -14,
	}),
	"bronze-owl-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.2, 0.5), pitch: 81 + v },
			rush(0, { attack: 0.01, decay: 0.1, gain: 0.6, cutoff: 3600, opens: 1200 }),
		],
		loudness: -13,
	}),
} as const satisfies Recipes<(typeof BRONZE_SPECIES)[number]>;
