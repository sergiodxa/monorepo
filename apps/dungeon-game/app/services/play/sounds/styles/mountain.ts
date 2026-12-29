/**
 * What the Oni Mountain sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MOUNTAIN_SPECIES } from "~/app/services/game/styles/mountain/species";

import type { Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const mountain = {
	"mountain-drum-tap": (v: number): Recipe => ({
		blips: [burst(0, 0.06, 0.8, 1800, 900), { instrument: thump(0.12, 0.7, 8), pitch: 50 + v }],
		loudness: -14,
	}),
	"mountain-drum": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.7, 1, 9), pitch: 31 + v },
			{ instrument: thump(0.4, 0.6, 6), pitch: 38 + v, at: 0.01 },
			burst(0, 0.12, 0.7, 500, 300),
			{ instrument: thump(0.5, 0.35, 5), pitch: 31 + v, at: 0.24 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -9.5,
	}),
	"oni-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.2,
					decay: 0.4,
					gain: 0.9,
					from: -6,
					time: 0.35,
					cutoff: 420,
				}),
				pitch: 33 + v,
			},
			{ instrument: clang(0.2, 0.2), pitch: 45 + v, at: 0.1 },
		],
		loudness: -13.5,
	}),
	"oni-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.04, decay: 0.18, gain: 0.8, cutoff: 700, opens: 1100 }),
			{ instrument: thump(0.3, 1, 12), pitch: 32 + v, at: 0.14 },
			{ instrument: clang(0.2, 0.4), pitch: 48 + v, at: 0.14 },
		],
		loudness: -11.5,
	}),
	"werewolf-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.34,
					gain: 0.8,
					from: 6,
					time: 0.25,
					cutoff: 1000,
				}),
				pitch: 43 + v,
			},
			{
				instrument: cry({
					attack: 0.08,
					decay: 0.24,
					gain: 0.3,
					from: -4,
					time: 0.2,
					cutoff: 1500,
				}),
				pitch: 56 + v,
				at: 0.1,
			},
		],
		loudness: -13.5,
	}),
	"werewolf-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.12, gain: 0.9, cutoff: 1300, opens: 2400 }),
			{
				instrument: growl({
					attack: 0.01,
					decay: 0.14,
					gain: 0.6,
					from: -5,
					time: 0.1,
					cutoff: 1400,
				}),
				pitch: 50 + v,
			},
			burst(0.05, 0.06, 0.6, 2600, 900),
		],
		loudness: -11.5,
	}),
	"two-tailed-cat-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.08, decay: 0.3, gain: 0.6, from: -7, time: 0.3, cutoff: 1900 }),
				pitch: 67 + v,
				at: 0,
			},
			rush(0.1, { attack: 0.2, decay: 0.3, gain: 0.5, cutoff: 900, opens: 1500 }),
		],
		loudness: -13.5,
	}),
	"two-tailed-cat-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.24, gain: 0.9, cutoff: 1200, opens: 2200 }),
			{
				instrument: cry({ attack: 0.01, decay: 0.14, gain: 0.4, from: 9, time: 0.1, cutoff: 2400 }),
				pitch: 72 + v,
				at: 0,
			},
			{ instrument: bell(0.3, 0.25), pitch: 79 + v, at: 0.04 },
		],
		loudness: -11.5,
	}),
	"wendigo-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.35, decay: 0.2, gain: 0.8, cutoff: 500, opens: 1500 }),
			{
				instrument: cry({ attack: 0.3, decay: 0.36, gain: 0.5, from: -5, time: 0.4, cutoff: 800 }),
				pitch: 47 + v,
				at: 0.05,
			},
		],
		loudness: -13.5,
	}),
	"wendigo-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.02, decay: 0.4, gain: 0.7, from: 10, time: 0.3, cutoff: 1200 }),
				pitch: 52 + v,
				at: 0,
			},
			rush(0, { attack: 0.02, decay: 0.3, gain: 0.8, cutoff: 900, opens: 1600 }),
			{ instrument: thump(0.1, 0.6, 10), pitch: 40 + v, at: 0.08 },
		],
		loudness: -11.5,
	}),
	"troll-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.25,
					decay: 0.45,
					gain: 0.9,
					from: -5,
					time: 0.4,
					cutoff: 320,
				}),
				pitch: 29 + v,
			},
			...crackle(0.1, 8, 0.6, 0.4, 700 + v * 60, v),
		],
		loudness: -13.5,
	}),
	"troll-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.2, gain: 0.7, cutoff: 700, opens: 900 }),
			{ instrument: thump(0.32, 1, 12), pitch: 28 + v, at: 0.18 },
			burst(0.18, 0.2, 0.8, 900, 400),
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof MOUNTAIN_SPECIES)[number]>;
