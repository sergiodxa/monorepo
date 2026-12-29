/**
 * What the ghosts sound like: water dripping under a bell, a breath over embers, and an old sword that salutes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GHOSTS_SPECIES } from "~/app/services/game/styles/ghosts/species";

import type { Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const ghosts = {
	"castaway-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.25, decay: 0.35, gain: 0.45, from: 4, time: 0.5, cutoff: 620 }),
				pitch: 50 + v,
			},
			{ instrument: bell(0.4, 0.35), pitch: 62 + v, at: 0.08 },
			{ instrument: thump(0.05, 0.4, -9), pitch: 72 + v, at: 0.3 },
			{ instrument: thump(0.05, 0.4, -9), pitch: 76 + v, at: 0.46 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.35 }],
		loudness: -14.5,
	}),
	"castaway-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.2, gain: 0.9, cutoff: 700, opens: 1500 }),
			{ instrument: thump(0.12, 0.6, 8), pitch: 45 + v, at: 0.12 },
			burst(0.14, 0.2, 0.5, 1300, -500),
		],
		loudness: -12,
	}),
	"cinder-ghost-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.3, decay: 0.3, gain: 0.45, from: -5, time: 0.5, cutoff: 820 }),
				pitch: 62 + v,
			},
			...crackle(0.05, 9, 0.6, 0.4, 2400, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -14.5,
	}),
	"cinder-ghost-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.28, gain: 0.9, cutoff: 900, opens: 1900 }),
			...crackle(0.04, 7, 0.3, 0.5, 2100, v),
		],
		loudness: -12.5,
	}),
	"ghost-knight-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.3, 0.4), pitch: 72 + v },
			{ instrument: clang(0.35, 0.35), pitch: 79 + v, at: 0.16 },
			{
				instrument: cry({ attack: 0.2, decay: 0.3, gain: 0.4, from: -4, time: 0.4, cutoff: 560 }),
				pitch: 46 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.35 }],
		loudness: -14,
	}),
	"ghost-knight-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.12, gain: 0.9, cutoff: 1500, opens: 2600 }),
			{ instrument: clang(0.16, 0.6), pitch: 69 + v, at: 0.08 },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof GHOSTS_SPECIES)[number]>;
