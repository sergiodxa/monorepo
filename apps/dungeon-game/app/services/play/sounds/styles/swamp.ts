/**
 * What the Swamp sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SWAMP_SPECIES } from "~/app/services/game/styles/swamp/species";

import type { Recipe } from "../recipe";

import { bell, burst, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const swamp = {
	"swamp-bubble": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.03,
					decay: 0.16,
					gain: 0.5,
					from: -9,
					time: 0.14,
					cutoff: 900,
				}),
				pitch: 60 + v,
			},
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.12,
					gain: 0.4,
					from: -9,
					time: 0.1,
					cutoff: 1100,
				}),
				pitch: 67 + v,
				at: 0.12,
			},
		],
		loudness: -17,
	}),
	"swamp-burst": (v: number): Recipe => ({
		blips: [
			burst(0, 0.08, 0.9, 1800, 900),
			{ instrument: thump(0.12, 0.6, 12), pitch: 50 + v },
			rush(0.04, { attack: 0.03, decay: 0.4, gain: 0.6, cutoff: 1500, opens: -500 }),
		],
		loudness: -13,
	}),
	"lizardman-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.26, gain: 0.6, cutoff: 3000, opens: 900 }),
			{
				instrument: growl({
					attack: 0.04,
					decay: 0.24,
					gain: 0.6,
					from: -4,
					time: 0.2,
					cutoff: 800,
				}),
				pitch: 48 + v,
				at: 0.05,
			},
		],
		loudness: -13.5,
	}),
	"lizardman-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.14, gain: 0.8, cutoff: 2200, opens: 1600 }),
			{
				instrument: growl({
					attack: 0.01,
					decay: 0.16,
					gain: 0.6,
					from: 6,
					time: 0.1,
					cutoff: 1100,
				}),
				pitch: 52 + v,
			},
			burst(0.08, 0.07, 0.6, 1500, 600),
		],
		loudness: -11.5,
	}),
	"fishman-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.02, decay: 0.12, gain: 0.5, from: -7, time: 0.1, cutoff: 800 }),
				pitch: 55 + v,
			},
			{
				instrument: cry({ attack: 0.02, decay: 0.14, gain: 0.5, from: -7, time: 0.1, cutoff: 900 }),
				pitch: 59 + v,
				at: 0.14,
			},
		],
		loudness: -13.5,
	}),
	"fishman-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.8, cutoff: 1300, opens: 1800 }),
			{
				instrument: cry({ attack: 0.01, decay: 0.14, gain: 0.5, from: 8, time: 0.1, cutoff: 1500 }),
				pitch: 64 + v,
			},
		],
		loudness: -11.5,
	}),
	"octopus-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.25, decay: 0.2, gain: 0.5, from: -8, time: 0.3, cutoff: 600 }),
				pitch: 45 + v,
			},
			burst(0.12, 0.16, 0.5, 500, 300),
		],
		loudness: -13.5,
	}),
	"octopus-attack": (v: number): Recipe => ({
		blips: [
			burst(0, 0.14, 0.9, 900, 600),
			{ instrument: thump(0.14, 0.7, 14), pitch: 47 + v },
			...crackle(0.06, 5, 0.18, 0.35, 900, v),
		],
		loudness: -11.5,
	}),
	"kappa-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.1,
					gain: 0.6,
					from: -5,
					time: 0.08,
					cutoff: 1000,
				}),
				pitch: 62 + v,
			},
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.14,
					gain: 0.6,
					from: -5,
					time: 0.08,
					cutoff: 1000,
				}),
				pitch: 57 + v,
				at: 0.12,
			},
		],
		loudness: -13.5,
	}),
	"kappa-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.9, 11), pitch: 38 + v },
			burst(0.02, 0.16, 0.8, 1100, 500),
			{ instrument: bell(0.12, 0.25), pitch: 72 + v, at: 0.02 },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof SWAMP_SPECIES)[number]>;
