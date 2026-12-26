/**
 * The sounds of the spells of runes, each when it leaves the hand, on its way and where it lands. Runes are a
 * chisel on stone and a low bell under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, chime, clang, crackle, growl, rush, thump } from "../recipe";

import { after } from "./gestures";

/** The recipes of the spells of runes, each given the number of its variant to shift by. */
export const runes = {
	"blast-rune-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.05, 0.3), pitch: 74 + v },
			{ instrument: thump(0.1, 0.5, 6), pitch: 46 + v, at: 0.03 },
			...after(0.05, chime([62 + v, 69 + v], 0.05, 0.25, 0.25)),
		],
		loudness: -13,
	}),
	"blast-rune-flight": (v: number): Recipe => ({
		blips: chime([50 + v, 57 + v], 0.25, 0.5, 0.12),
		loudness: -26,
	}),
	"blast-rune-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.24, 1, 20), pitch: 36 + v },
			burst(0, 0.14, 0.7, 900, 1500),
			{ instrument: clang(0.12, 0.2), pitch: 67 + v },
			...crackle(0.05, 6, 0.3, 0.35, 1300, v),
		],
		loudness: -10,
	}),
	"binding-rune-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.05, 0.3), pitch: 69 + v },
			{ instrument: clang(0.05, 0.25), pitch: 76 + v, at: 0.07 },
			...after(0.08, chime([57 + v, 60 + v], 0.07, 0.35, 0.25)),
		],
		loudness: -13,
	}),
	"binding-rune-flight": (v: number): Recipe => ({
		blips: [0, 0.18, 0.42].map((at, index) => ({
			instrument: clang(0.05, 0.12),
			pitch: 80 + v - index * 3,
			at,
		})),
		loudness: -25,
	}),
	"binding-rune-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.9, 14), pitch: 38 + v },
			...[0, 0.05, 0.1, 0.16].map((at, index) => ({
				instrument: clang(0.07, 0.24),
				pitch: 72 + v + (index % 2) * 5,
				at,
			})),
			burst(0, 0.08, 0.4, 1400, 1200),
		],
		loudness: -11,
	}),
	"runic-circle-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: growl({ attack: 0.12, decay: 0.7, gain: 0.4, cutoff: 300 }), pitch: 36 + v },
			...chime([50 + v, 57 + v, 62 + v, 69 + v], 0.08, 0.7, 0.3),
			rush(0, { attack: 0.3, decay: 0.3, gain: 0.3, cutoff: 500, opens: 1800 }),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.35 }],
		loudness: -10.5,
	}),
	"runic-circle-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: growl({ attack: 0.3, decay: 0.5, gain: 0.25, cutoff: 260 }), pitch: 38 + v },
			...chime([57 + v, 62 + v], 0.3, 0.5, 0.12),
		],
		loudness: -21,
	}),
	"runic-circle-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 22), pitch: 32 + v },
			burst(0, 0.22, 0.8, 600, 1800),
			...chime([57 + v, 64 + v, 69 + v], 0.03, 0.6, 0.25),
			...crackle(0.08, 8, 0.5, 0.35, 1100, v),
		],
		loudness: -9,
	}),
	"rune-guardian-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.8, gain: 0.45, from: -5, time: 0.5 }),
				pitch: 31 + v,
			},
			...crackle(0, 9, 1, 0.35, 1000, v),
			{ instrument: thump(0.4, 0.9, 14), pitch: 33 + v, at: 0.7 },
			...after(0.7, chime([50 + v, 57 + v, 62 + v], 0.09, 0.8, 0.28)),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -9.5,
	}),
	"rune-guardian-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.05, 0.2), pitch: 76 + v },
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.4, cutoff: 1400, opens: -600 }),
		],
		loudness: -17,
	}),
	"rune-guardian-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.12, 0.8, 12), pitch: 43 + v },
			{ instrument: clang(0.08, 0.25), pitch: 71 + v },
			...crackle(0.03, 5, 0.25, 0.3, 1400, v),
		],
		loudness: -11.5,
	}),
} as const;
