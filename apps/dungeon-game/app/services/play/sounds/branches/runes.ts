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
	"valkyrie-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.18, decay: 0.9, gain: 0.35, from: -7, time: 0.35 }),
				pitch: 45 + v,
			},
			rush(0.1, { attack: 0.35, decay: 0.4, gain: 0.35, cutoff: 700, opens: 2400 }),
			...after(0.35, chime([57 + v, 64 + v, 69 + v, 76 + v], 0.09, 0.9, 0.3)),
			{ instrument: clang(0.2, 0.25), pitch: 81 + v, at: 0.75 },
		],
		effects: [{ type: "reverb", size: 0.75, mix: 0.35 }],
		loudness: -10,
	}),
	"valkyrie-flight": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.16, gain: 0.45, cutoff: 700, opens: 1500 }),
			rush(0.14, { attack: 0.04, decay: 0.14, gain: 0.3, cutoff: 900, opens: 900 }),
			{ instrument: clang(0.06, 0.12), pitch: 83 + v, at: 0.05 },
		],
		loudness: -18,
	}),
	"valkyrie-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.1, gain: 0.5, cutoff: 1800, opens: -900 }),
			{ instrument: clang(0.12, 0.3), pitch: 78 + v, at: 0.02 },
			{ instrument: thump(0.1, 0.6, 10), pitch: 45 + v, at: 0.02 },
			...after(0.04, chime([69 + v, 76 + v], 0.04, 0.25, 0.14)),
		],
		loudness: -12,
	}),
} as const;
