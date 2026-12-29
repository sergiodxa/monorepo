/**
 * The sounds of the Cursed Castle: what its detail does, and the signal and the attack of each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CASTLE_SPECIES } from "~/app/services/game/styles/castle/species";

import type { Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const castle = {
	"castle-creak": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.12, decay: 0.3, gain: 0.5, from: 5, time: 0.3, cutoff: 1500 }),
				pitch: 52 + v,
				at: 0,
			},
			{
				instrument: cry({ attack: 0.1, decay: 0.34, gain: 0.5, from: -4, time: 0.3, cutoff: 1300 }),
				pitch: 57 + v,
				at: 0.38,
			},
			...crackle(0.1, 6, 0.7, 0.3, 3000, v),
		],
		loudness: -15,
	}),
	"castle-crash": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.9, 10), pitch: 36 + v },
			{ instrument: clang(0.5, 0.6), pitch: 64 + v },
			{ instrument: clang(0.4, 0.4), pitch: 71 + v, at: 0.05 },
			burst(0, 0.2, 0.8, 2400, 900),
			...crackle(0.06, 12, 0.5, 0.5, 4200, v),
		],
		loudness: -10.5,
	}),
	"empty-armor-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.18, 0.35), pitch: 52 + v },
			{ instrument: clang(0.14, 0.3), pitch: 57 + v, at: 0.16 },
			...crackle(0, 6, 0.4, 0.3, 2400, v),
		],
		loudness: -13.5,
	}),
	"empty-armor-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.24, gain: 0.8, cutoff: 1100, opens: 1500 }),
			{ instrument: clang(0.16, 0.5), pitch: 60 + v, at: 0.02 },
		],
		loudness: -11.5,
	}),
	"spell-book-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 12, 0.35, 0.5, 1900, v),
			{ instrument: bell(0.4, 0.3), pitch: 79 + v, at: 0.18 },
		],
		loudness: -13.5,
	}),
	"spell-book-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.16, gain: 0.8, cutoff: 1500, opens: 2200 }),
			{ instrument: bell(0.3, 0.4), pitch: 84 + v, at: 0.03 },
			burst(0, 0.06, 0.6, 1400, 600),
		],
		loudness: -11.5,
	}),
	"vampire-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.16, decay: 0.24, gain: 0.8, cutoff: 600, opens: 1300 }),
			{
				instrument: cry({
					attack: 0.12,
					decay: 0.3,
					gain: 0.35,
					from: -5,
					time: 0.3,
					cutoff: 1100,
				}),
				pitch: 58 + v,
				at: 0.08,
			},
		],
		loudness: -13.5,
	}),
	"vampire-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.3, gain: 0.9, cutoff: 900, opens: 2400 }),
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.16,
					gain: 0.4,
					from: 7,
					time: 0.12,
					cutoff: 1700,
				}),
				pitch: 65 + v,
				at: 0.04,
			},
		],
		loudness: -11.5,
	}),
	"dark-mage-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.6, 0.4), pitch: 58 + v },
			{ instrument: bell(0.5, 0.35), pitch: 61 + v, at: 0.18 },
			{ instrument: bell(0.5, 0.3), pitch: 64 + v, at: 0.36 },
			rush(0.1, { attack: 0.3, decay: 0.3, gain: 0.3, cutoff: 500, opens: 700 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -13.5,
	}),
	"dark-mage-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.7, -9), pitch: 48 + v },
			rush(0, { attack: 0.02, decay: 0.3, gain: 0.7, cutoff: 800, opens: 1600 }),
			{ instrument: bell(0.3, 0.3), pitch: 70 + v, at: 0.04 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11.5,
	}),
	"headless-rider-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.06, decay: 0.4, gain: 0.7, from: 8, time: 0.3, cutoff: 1300 }),
				pitch: 55 + v,
				at: 0,
			},
			{ instrument: thump(0.06, 0.6, 10), pitch: 50 + v, at: 0.3 },
			{ instrument: thump(0.06, 0.6, 10), pitch: 50 + v, at: 0.42 },
		],
		loudness: -13.5,
	}),
	"headless-rider-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.08, 0.9, 10), pitch: 44 + v },
			{ instrument: thump(0.08, 0.8, 10), pitch: 42 + v, at: 0.12 },
			{ instrument: thump(0.08, 0.8, 10), pitch: 44 + v, at: 0.24 },
			rush(0, { attack: 0.05, decay: 0.3, gain: 0.6, cutoff: 900, opens: 1200 }),
			{ instrument: clang(0.12, 0.25), pitch: 62 + v, at: 0.06 },
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof CASTLE_SPECIES)[number]>;
