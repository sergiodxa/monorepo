/**
 * The sounds of the spells of darkness, each when it leaves the hand, on its way and where it lands. Darkness is a voice that falls;
 * the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, cry, growl, rush, thump } from "../recipe";

/** The recipes of the spells of darkness, each given the number of its variant to shift by. */
export const darkness = {
	"venom-dart-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.09, gain: 0.7, cutoff: 2400 + v * 100, opens: -1200 }),
			{
				instrument: cry({ attack: 0.004, decay: 0.12, gain: 0.35, from: 7, time: 0.08 }),
				pitch: 58 + v,
			},
		],
		loudness: -14,
	}),
	"venom-dart-flight": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.28, gain: 0.4, cutoff: 1300 + v * 60, resonance: 0.7 }),
			{ instrument: growl({ attack: 0.08, decay: 0.3, gain: 0.2, cutoff: 500 }), pitch: 45 + v },
		],
		loudness: -21,
	}),
	"venom-dart-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.08, 0.6, 9), pitch: 50 + v },
			...[0.03, 0.09, 0.17].map((at, index) => ({
				instrument: cry({ attack: 0.004, decay: 0.07, gain: 0.35, from: -9, time: 0.05 }),
				pitch: 62 + v + index * 4,
				at,
			})),
			burst(0, 0.08, 0.4, 1500, 1200),
		],
		loudness: -12.5,
	}),
	"mist-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.25, decay: 0.6, gain: 0.8, cutoff: 500 + v * 40, opens: 700 }),
			{
				instrument: cry({ attack: 0.2, decay: 0.5, gain: 0.25, from: 6, time: 0.5, cutoff: 800 }),
				pitch: 50 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -12.5,
	}),
	"mist-flight": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.7, decay: 1, gain: 0.6, cutoff: 420 + v * 40, opens: 260 }),
			...[0.3, 0.9, 1.5].map((at, index) => ({
				instrument: cry({ attack: 0.01, decay: 0.09, gain: 0.2, from: -7, time: 0.07 }),
				pitch: 57 + v + ((index * 5) % 7),
				at,
			})),
		],
		loudness: -20,
	}),
	"mist-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.3, gain: 0.7, cutoff: 900 + v * 60, opens: -500 }),
			{ instrument: thump(0.1, 0.4, 7), pitch: 45 + v },
		],
		loudness: -14,
	}),
	"eclipse-cast": (v: number): Recipe => ({
		blips: [
			...[57, 53, 50, 45].map((pitch, index) => ({
				instrument: cry({ attack: 0.06, decay: 0.7, gain: 0.35, cutoff: 1100 - index * 180 }),
				pitch: pitch + v,
				at: index * 0.16,
			})),
			{ instrument: growl({ attack: 0.4, decay: 0.9, gain: 0.5, cutoff: 240 }), pitch: 29 + v },
			rush(0, { attack: 0.6, decay: 0.5, gain: 0.5, cutoff: 1800, opens: -1400 }),
		],
		effects: [{ type: "reverb", size: 0.95, mix: 0.45 }],
		loudness: -9.5,
	}),
	"eclipse-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: growl({ attack: 0.8, decay: 1.1, gain: 0.5, cutoff: 200 }), pitch: 29 + v },
			{ instrument: cry({ attack: 0.7, decay: 1, gain: 0.18, cutoff: 700 }), pitch: 45 + v },
			{ instrument: cry({ attack: 0.7, decay: 1, gain: 0.14, cutoff: 700 }), pitch: 51 + v },
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -18,
	}),
	"eclipse-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.7, 1, 22), pitch: 27 + v },
			burst(0, 0.5, 0.8, 420, 1800),
			{
				instrument: cry({ attack: 0.01, decay: 0.7, gain: 0.4, from: 12, time: 0.5 }),
				pitch: 45 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -8,
	}),
	"shadow-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: growl({ attack: 0.5, decay: 0.7, gain: 0.45, cutoff: 260 }), pitch: 33 + v },
			rush(0, { attack: 0.7, decay: 0.25, gain: 0.6, cutoff: 500, opens: 1500 }),
			...[52, 51, 46].map((pitch, index) => ({
				instrument: cry({ attack: 0.1, decay: 0.5, gain: 0.25, from: 5, time: 0.4, cutoff: 900 }),
				pitch: pitch + v,
				at: index * 0.3,
			})),
			{ instrument: thump(0.4, 0.8, 14), pitch: 31 + v, at: 1 },
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.45 }],
		loudness: -10,
	}),
	"shadow-flight": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.14, decay: 0.12, gain: 0.6, cutoff: 700 + v * 60, opens: 1500 }),
			{
				instrument: cry({ attack: 0.05, decay: 0.2, gain: 0.2, from: -8, time: 0.2, cutoff: 900 }),
				pitch: 52 + v,
			},
		],
		loudness: -18,
	}),
	"shadow-impact": (v: number): Recipe => ({
		blips: [
			...[0, 0.03, 0.06].map((at) => burst(at, 0.07, 0.7, 2600 + v * 90, 1800)),
			{ instrument: thump(0.12, 0.6, 9), pitch: 43 + v },
			{ instrument: growl({ attack: 0.01, decay: 0.18, gain: 0.3, cutoff: 420 }), pitch: 38 + v },
		],
		loudness: -11.5,
	}),
} as const;
