/**
 * What the Temple of Serpents sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SERPENTS_SPECIES } from "~/app/services/game/styles/serpents/species";

import type { Recipe } from "../recipe";

import { bell, burst, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const serpents = {
	"serpents-eyes": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.5, 0.4), pitch: 79 + v },
			rush(0, { attack: 0.3, decay: 0.3, gain: 0.35, cutoff: 3200, opens: 800 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -16,
	}),
	"serpents-spit": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.16, gain: 0.9, cutoff: 2400, opens: -900 }),
			burst(0.02, 0.08, 0.6, 900 + v * 40, 500),
		],
		loudness: -13,
	}),
	"lamia-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.3, gain: 0.6, cutoff: 3600, opens: 700 }),
			{
				instrument: cry({
					attack: 0.05,
					decay: 0.24,
					gain: 0.4,
					from: -5,
					time: 0.2,
					cutoff: 1200,
				}),
				pitch: 62 + v,
				at: 0.04,
			},
		],
		loudness: -13.5,
	}),
	"lamia-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.9, cutoff: 1100, opens: 1900 }),
			{ instrument: thump(0.14, 0.7, 9), pitch: 42 + v, at: 0.08 },
		],
		loudness: -11.5,
	}),
	"gorgon-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 9, 0.5, 0.35, 4200, v),
			rush(0, { attack: 0.2, decay: 0.4, gain: 0.5, cutoff: 3400, opens: 900 }),
			{ instrument: bell(0.7, 0.3), pitch: 66 + v, at: 0.2 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -13.5,
	}),
	"gorgon-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.5, 0.5), pitch: 78 + v },
			{ instrument: bell(0.5, 0.4), pitch: 84 + v, at: 0.04 },
			...crackle(0.06, 9, 0.3, 0.6, 1800, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11.5,
	}),
	"basilisk-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.12,
					decay: 0.5,
					gain: 0.8,
					from: -5,
					time: 0.5,
					cutoff: 520,
				}),
				pitch: 40 + v,
			},
			{ instrument: bell(0.6, 0.25), pitch: 71 + v, at: 0.3 },
		],
		loudness: -13.5,
	}),
	"basilisk-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.01,
					decay: 0.24,
					gain: 0.7,
					from: 7,
					time: 0.15,
					cutoff: 1200,
				}),
				pitch: 47 + v,
			},
			{ instrument: bell(0.4, 0.5), pitch: 73 + v, at: 0.02 },
			...crackle(0.06, 8, 0.3, 0.5, 1400, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof SERPENTS_SPECIES)[number]>;
