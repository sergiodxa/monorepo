/**
 * What the elementals that fight on their own sound like: the same low breath under all of them, which no elemental of the
 * character has, and over it what each is made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ELEMENTALS_SPECIES } from "~/app/services/game/styles/elementals/species";

import type { Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** An elemental as it gathers its strength: a hollow breath, higher or lower, and its element. */
function gathers(pitch: number, ...element: Recipe["blips"]): Recipe {
	return {
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.3, gain: 0.5, from: -5, time: 0.4, cutoff: 480 }),
				pitch: 38 + pitch,
			},
			...element,
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.22 }],
		loudness: -13.5,
	};
}

/** An elemental as it lets go of it. */
function strikes(...element: Recipe["blips"]): Recipe {
	return { blips: element, loudness: -11.5 };
}

/** The recipes. */
export const elementals = {
	"wild-shadow-signal": (v: number): Recipe =>
		gathers(v - 2, {
			instrument: cry({ attack: 0.3, decay: 0.25, gain: 0.35, from: 7, time: 0.5, cutoff: 700 }),
			pitch: 53 + v,
		}),
	"wild-shadow-attack": (v: number): Recipe =>
		strikes(
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.8, cutoff: 1500, opens: -900 }),
			rush(0.1, { attack: 0.02, decay: 0.16, gain: 0.7, cutoff: 1300, opens: -800 }),
			{ instrument: thump(0.12, 0.5, 6), pitch: 41 + v, at: 0.06 },
		),
	"wild-earth-signal": (v: number): Recipe => gathers(v - 6, ...crackle(0.05, 9, 0.6, 0.5, 620, v)),
	"wild-earth-attack": (v: number): Recipe =>
		strikes(
			{ instrument: thump(0.3, 1, 11), pitch: 32 + v },
			burst(0, 0.2, 0.8, 480, 420),
			...crackle(0.12, 7, 0.4, 0.5, 700, v),
		),
	"wild-light-signal": (v: number): Recipe =>
		gathers(
			v + 5,
			{ instrument: bell(0.4, 0.4), pitch: 79 + v, at: 0.05 },
			{ instrument: bell(0.4, 0.4), pitch: 85 + v, at: 0.3 },
		),
	"wild-light-attack": (v: number): Recipe =>
		strikes(
			{ instrument: bell(0.4, 0.8), pitch: 91 + v },
			{ instrument: bell(0.3, 0.5), pitch: 97 + v, at: 0.04 },
			rush(0, { attack: 0.01, decay: 0.24, gain: 0.7, cutoff: 3600, opens: 2400 }),
		),
	"wild-air-signal": (v: number): Recipe =>
		gathers(
			v + 2,
			rush(0, { attack: 0.5, decay: 0.2, gain: 0.8, cutoff: 700, opens: 1500, resonance: 0.5 }),
		),
	"wild-air-attack": (v: number): Recipe =>
		strikes(
			rush(0, { attack: 0.02, decay: 0.4, gain: 1, cutoff: 1900, opens: -1200, resonance: 0.4 }),
			{ instrument: thump(0.14, 0.5, 8), pitch: 43 + v },
		),
	"wild-water-signal": (v: number): Recipe =>
		gathers(
			v,
			{ instrument: thump(0.07, 0.5, 14), pitch: 64 + v, at: 0.08 },
			{ instrument: thump(0.07, 0.5, 14), pitch: 69 + v, at: 0.26 },
			{ instrument: thump(0.07, 0.5, 14), pitch: 74 + v, at: 0.42 },
		),
	"wild-water-attack": (v: number): Recipe =>
		strikes(
			rush(0, { attack: 0.03, decay: 0.34, gain: 1, cutoff: 900, opens: 1300 }),
			burst(0.06, 0.2, 0.7, 700, 500),
			{ instrument: thump(0.12, 0.5, 12), pitch: 50 + v, at: 0.04 },
		),
	"wild-fire-signal": (v: number): Recipe =>
		gathers(
			v + 1,
			rush(0, { attack: 0.4, decay: 0.3, gain: 0.6, cutoff: 420, opens: 1200 }),
			...crackle(0.1, 7, 0.6, 0.3, 1900, v),
		),
	"wild-fire-attack": (v: number): Recipe =>
		strikes(
			rush(0, { attack: 0.01, decay: 0.3, gain: 1, cutoff: 700, opens: 2400 }),
			{ instrument: thump(0.18, 0.7, 12), pitch: 40 + v },
			...crackle(0.12, 6, 0.4, 0.35, 2300, v),
		),
	"wild-thunder-signal": (v: number): Recipe =>
		gathers(v + 4, ...crackle(0, 12, 0.5, 0.45, 5200, v)),
	"wild-thunder-attack": (v: number): Recipe =>
		strikes(
			burst(0, 0.1, 1, 5200, 1200),
			{ instrument: thump(0.2, 0.9, 16), pitch: 42 + v },
			...crackle(0.05, 9, 0.3, 0.5, 4600, v),
		),
	"wild-ice-signal": (v: number): Recipe =>
		gathers(
			v - 3,
			{ instrument: bell(0.3, 0.3), pitch: 90 + v, at: 0.1 },
			...crackle(0.15, 6, 0.5, 0.35, 3400, v),
		),
	"wild-ice-attack": (v: number): Recipe =>
		strikes({ instrument: clang(0.08, 0.5), pitch: 74 + v }, ...crackle(0, 9, 0.35, 0.6, 3800, v), {
			instrument: thump(0.14, 0.7, 10),
			pitch: 45 + v,
		}),
} as const satisfies Recipes<(typeof ELEMENTALS_SPECIES)[number]>;
