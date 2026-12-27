/**
 * What the Loom sounds like: its detail, and each of its monsters before it strikes and as it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LOOM_SPECIES } from "~/app/services/game/styles/loom/species";

import type { Recipe } from "../recipe";

import { bell, burst, buzz, crackle, cry, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const loom = {
	"loom-cut": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.11, gain: 0.5, cutoff: 2600, opens: 5200 }),
			...[0, 0.03, 0.07].map((at, index) => ({
				instrument: bell(0.05, 0.3),
				pitch: 79 + v - index * 5,
				at,
			})),
		],
		loudness: -16,
	}),
	"loom-flare": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.3, decay: 0.16, gain: 0.7, cutoff: 700, opens: 2800 }),
			...crackle(0.02, 9, 0.4, 0.4, 2600, v),
		],
		loudness: -14,
	}),
	"spiderling-signal": (v: number): Recipe => ({
		blips: [0, 0.06, 0.12, 0.2, 0.26].map((at, index) => ({
			instrument: buzz({ attack: 0.004, decay: 0.035, gain: 0.5, from: 4, cutoff: 3200 }),
			pitch: 82 + v + (index % 2) * 4,
			at,
		})),
		loudness: -15,
	}),
	"spiderling-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.005, decay: 0.09, gain: 0.55, from: 7, time: 0.05 }),
				pitch: 80 + v,
			},
			{ instrument: thump(0.06, 0.5, 6), pitch: 52 + v, at: 0.03 },
		],
		loudness: -14,
	}),
	"mantis-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.26, decay: 0.05, gain: 0.35, cutoff: 1800, opens: 4600 }),
			...[0.02, 0.3].map((at, index) => ({
				instrument: bell(0.12, 0.45),
				pitch: 86 + v + index * 3,
				at,
			})),
		],
		loudness: -13.5,
	}),
	"mantis-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.015, decay: 0.08, gain: 0.8, cutoff: 1800, opens: 5200 }),
			{ instrument: bell(0.1, 0.4), pitch: 81 + v, at: 0.02 },
			burst(0.03, 0.05, 0.5, 3400),
		],
		loudness: -12,
	}),
	"weaver-signal": (v: number): Recipe => ({
		blips: [
			...[0, 0.1, 0.2, 0.3, 0.4].map((at, index) => ({
				instrument: bell(0.16, 0.42),
				pitch: 67 + v + [0, 3, 6, 9, 13][index]!,
				at,
			})),
			{
				instrument: cry({ attack: 0.2, decay: 0.3, gain: 0.25, from: -2, time: 0.4, cutoff: 1400 }),
				pitch: 62 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.26 }],
		loudness: -14,
	}),
	"weaver-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.6, cutoff: 2200, opens: 4200 }),
			{
				instrument: cry({ attack: 0.01, decay: 0.18, gain: 0.45, from: 9, time: 0.12 }),
				pitch: 66 + v,
			},
		],
		loudness: -12.5,
	}),
} as const satisfies Recipes<(typeof LOOM_SPECIES)[number]>;
