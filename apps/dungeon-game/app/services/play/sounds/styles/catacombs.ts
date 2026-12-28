/**
 * What the Catacombs sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CATACOMBS_SPECIES } from "~/app/services/game/styles/catacombs/species";

import type { Recipe } from "../recipe";

import { bell, burst, crackle, cry, growl, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const catacombs = {
	"catacombs-rattle": (v: number): Recipe => ({
		blips: [...crackle(0, 14, 0.6, 0.55, 2200 + v * 60, v)],
		loudness: -15,
	}),
	"catacombs-ribs": (v: number): Recipe => ({
		blips: [
			burst(0, 0.1, 0.9, 1600, 700),
			{ instrument: thump(0.14, 0.8, 9), pitch: 42 + v },
			...crackle(0.04, 7, 0.2, 0.5, 2600 + v * 60, v),
		],
		loudness: -12.5,
	}),
	"ghoul-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.05, decay: 0.3, gain: 0.8, from: 7, time: 0.3, cutoff: 900 }),
				pitch: 45 + v,
			},
			...crackle(0.1, 5, 0.25, 0.3, 1500 + v * 60, v),
		],
		loudness: -13.5,
	}),
	"ghoul-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.01, decay: 0.16, gain: 0.6, from: 8, time: 0.1, cutoff: 1500 }),
				pitch: 57 + v,
			},
			burst(0.05, 0.09, 0.9, 2200, 900),
		],
		loudness: -11.5,
	}),
	"crawling-hand-signal": (v: number): Recipe => ({
		blips: [0, 0.08, 0.15, 0.21].map((at, index) => ({
			instrument: thump(0.04, 0.6, 14),
			pitch: 62 + v + index * 2,
			at,
		})),
		loudness: -13.5,
	}),
	"crawling-hand-attack": (v: number): Recipe => ({
		blips: [
			burst(0, 0.07, 0.9, 1300, 700),
			{ instrument: thump(0.08, 0.8, 9), pitch: 50 + v, at: 0.03 },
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
} as const satisfies Recipes<(typeof CATACOMBS_SPECIES)[number]>;
