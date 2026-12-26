/**
 * The sounds of the spells of wind, each when it leaves the hand, on its way and where it lands. Wind is air alone;
 * the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, cry, growl, rush, thump } from "../recipe";

/** The recipes of the spells of wind, each given the number of its variant to shift by. */
export const wind = {
	"gust-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.9, cutoff: 1100 + v * 90, opens: 2400 }),
			rush(0.05, { attack: 0.03, decay: 0.12, gain: 0.4, cutoff: 3200, opens: -1400 }),
		],
		loudness: -13,
	}),
	"gust-flight": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.1,
				decay: 0.35,
				gain: 0.6,
				cutoff: 1500 + v * 90,
				opens: 700,
				resonance: 0.6,
			}),
		],
		loudness: -20,
	}),
	"gust-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.06, 0.8, 2600, 1800),
			rush(0.02, { attack: 0.01, decay: 0.22, gain: 0.7, cutoff: 1800 + v * 90, opens: -1200 }),
			{ instrument: thump(0.1, 0.5, 10), pitch: 47 + v },
		],
		loudness: -11.5,
	}),
	"whirlwind-cast": (v: number): Recipe => ({
		blips: [0, 0.14, 0.28].map((at, index) =>
			rush(at, {
				attack: 0.12,
				decay: 0.24,
				gain: 0.6 + index * 0.12,
				cutoff: 600 + index * 260 + v * 60,
				opens: 1500,
				resonance: 0.7,
			}),
		),
		loudness: -11.5,
	}),
	"whirlwind-flight": (v: number): Recipe => ({
		blips: [0, 0.7, 1.4].map((at) =>
			rush(at, {
				attack: 0.35,
				decay: 0.5,
				gain: 0.7,
				cutoff: 620 + v * 60,
				opens: 900,
				resonance: 0.8,
			}),
		),
		loudness: -18.5,
	}),
	"whirlwind-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.3, gain: 0.9, cutoff: 1400 + v * 80, opens: -900 }),
			{ instrument: thump(0.12, 0.4, 9), pitch: 45 + v },
		],
		loudness: -13,
	}),
	"hurricane-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.5, decay: 0.6, gain: 0.9, cutoff: 350, opens: 2800, resonance: 0.7 }),
			{
				instrument: growl({ attack: 0.4, decay: 0.5, gain: 0.4, from: -7, time: 0.5 }),
				pitch: 34 + v,
			},
			{
				instrument: cry({ attack: 0.5, decay: 0.4, gain: 0.2, from: -9, time: 0.6 }),
				pitch: 69 + v,
			},
			burst(0.55, 0.5, 0.8, 700, 2600),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.3 }],
		loudness: -9.5,
	}),
	"hurricane-flight": (v: number): Recipe => ({
		blips: [
			...[0, 0.55, 1.1, 1.65].map((at, index) =>
				rush(at, {
					attack: 0.28,
					decay: 0.4,
					gain: 0.8,
					cutoff: 420 + (index % 2) * 240 + v * 50,
					opens: 1100,
					resonance: 0.8,
				}),
			),
			{ instrument: growl({ attack: 0.5, decay: 1.2, gain: 0.25, cutoff: 220 }), pitch: 33 + v },
		],
		loudness: -16.5,
	}),
	"hurricane-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.3, 0.9, 900, 2600),
			rush(0, { attack: 0.02, decay: 0.4, gain: 0.8, cutoff: 1700, opens: -1300 }),
			{ instrument: thump(0.3, 0.8, 15), pitch: 36 + v },
		],
		loudness: -10,
	}),
	"air-elemental-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.5, decay: 0.7, gain: 0.8, cutoff: 500 + v * 60, opens: 2600 }),
			rush(0.5, { attack: 0.4, decay: 0.6, gain: 0.6, cutoff: 2400, opens: -1500 }),
			{
				instrument: cry({ attack: 0.4, decay: 0.6, gain: 0.25, from: -7, time: 0.6 }),
				pitch: 64 + v,
			},
			{ instrument: thump(0.4, 0.7, 12), pitch: 38 + v, at: 1 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.35 }],
		loudness: -10,
	}),
	"air-elemental-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.22, decay: 0.24, gain: 0.7, cutoff: 700 + v * 70, opens: 2000 })],
		loudness: -17,
	}),
	"air-elemental-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.2, 0.8, 800 + v * 60, 2400),
			rush(0, { attack: 0.01, decay: 0.35, gain: 0.9, cutoff: 1500, opens: -1000 }),
			{ instrument: thump(0.25, 0.6, 12), pitch: 39 + v },
		],
		loudness: -10.5,
	}),
} as const;
