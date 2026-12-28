/**
 * What the monsters of the caves sound like: a signal and an attack for each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CAVES_SPECIES } from "~/app/services/game/styles/caves/species";

import type { Recipe } from "../recipe";

import { bell, burst, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const caves = {
	"slime-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.05, decay: 0.2, gain: 0.5, from: -6, time: 0.2, cutoff: 500 }),
				pitch: 50 + v,
			},
			burst(0.1, 0.16, 0.6, 420, 300),
		],
		loudness: -13.5,
	}),
	"slime-attack": (v: number): Recipe => ({
		blips: [
			burst(0, 0.12, 0.9, 700, 500),
			{ instrument: thump(0.12, 0.7, 10), pitch: 45 + v, at: 0.05 },
		],
		loudness: -11.5,
	}),
	"rat-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.01, decay: 0.07, gain: 0.5, from: 5, time: 0.05 }),
				pitch: 88 + v,
			},
			{
				instrument: cry({ attack: 0.01, decay: 0.06, gain: 0.5, from: 4, time: 0.04 }),
				pitch: 91 + v,
				at: 0.16,
			},
			{
				instrument: cry({ attack: 0.01, decay: 0.08, gain: 0.5, from: 6, time: 0.05 }),
				pitch: 89 + v,
				at: 0.3,
			},
		],
		loudness: -13.5,
	}),
	"rat-attack": (v: number): Recipe => ({
		blips: [
			...crackle(0, 6, 0.2, 0.5, 2400 + v * 60, v),
			{
				instrument: cry({ attack: 0.01, decay: 0.09, gain: 0.7, from: 8, time: 0.06 }),
				pitch: 86 + v,
				at: 0.04,
			},
		],
		loudness: -11.5,
	}),
	"kobold-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.12,
					gain: 0.6,
					from: -3,
					time: 0.08,
					cutoff: 1100,
				}),
				pitch: 67 + v,
			},
			{
				instrument: cry({ attack: 0.02, decay: 0.14, gain: 0.6, from: 4, time: 0.1, cutoff: 1200 }),
				pitch: 72 + v,
				at: 0.24,
			},
		],
		loudness: -13.5,
	}),
	"kobold-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.12, gain: 0.8, cutoff: 1800, opens: 2200 }),
			{
				instrument: cry({ attack: 0.01, decay: 0.1, gain: 0.5, from: 6, time: 0.06 }),
				pitch: 70 + v,
				at: 0.08,
			},
		],
		loudness: -11.5,
	}),
	"zombie-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.5, gain: 0.8, from: -3, time: 0.5, cutoff: 380 }),
				pitch: 36 + v,
			},
			{
				instrument: cry({ attack: 0.2, decay: 0.4, gain: 0.3, from: -4, time: 0.4, cutoff: 500 }),
				pitch: 45 + v,
				at: 0.2,
			},
		],
		loudness: -13.5,
	}),
	"zombie-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.26, 0.9, 9), pitch: 31 + v, at: 0.1 },
			burst(0.1, 0.18, 0.8, 800, 300),
		],
		loudness: -11.5,
	}),
	"wandering-eye-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.35, decay: 0.3, gain: 0.5, from: -9, time: 0.6, cutoff: 1500 }),
				pitch: 62 + v,
			},
			{ instrument: bell(0.3, 0.3), pitch: 86 + v, at: 0.4 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -13.5,
	}),
	"wandering-eye-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.2, gain: 0.8, cutoff: 3200, opens: 2600 }),
			{ instrument: bell(0.25, 0.6), pitch: 93 + v },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11.5,
	}),
	"goblin-mage-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 9, 0.6, 0.5, 1800 + v * 60, v),
			{
				instrument: cry({ attack: 0.1, decay: 0.3, gain: 0.35, from: 7, time: 0.4, cutoff: 1200 }),
				pitch: 70 + v,
				at: 0.1,
			},
		],
		loudness: -13.5,
	}),
	"goblin-mage-attack": (_v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.04, decay: 0.3, gain: 0.9, cutoff: 900, opens: 2000 }),
			burst(0.02, 0.16, 0.6, 1400, 500),
		],
		loudness: -11.5,
	}),
	"skeleton-mage-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 10, 0.6, 0.45, 2600 + v * 60, v),
			{ instrument: bell(0.6, 0.3), pitch: 74 + v, at: 0.2 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -13.5,
	}),
	"skeleton-mage-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.4, 0.5), pitch: 81 + v },
			burst(0.02, 0.18, 0.8, 3200, 1500),
			...crackle(0.05, 6, 0.2, 0.4, 2800 + v * 60, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11.5,
	}),
	"giant-rat-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.2,
					gain: 0.6,
					from: 4,
					time: 0.15,
					cutoff: 900,
				}),
				pitch: 58 + v,
			},
			{
				instrument: cry({ attack: 0.01, decay: 0.12, gain: 0.4, from: 5, time: 0.06 }),
				pitch: 78 + v,
				at: 0.12,
			},
		],
		loudness: -13.5,
	}),
	"giant-rat-attack": (v: number): Recipe => ({
		blips: [
			...crackle(0, 5, 0.14, 0.6, 1700 + v * 60, v),
			{ instrument: thump(0.09, 0.6, 8), pitch: 46 + v },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof CAVES_SPECIES)[number]>;
