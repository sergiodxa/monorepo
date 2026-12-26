/**
 * The sounds of the spells of ice, each when it leaves the hand, on its way and where it lands. Ice is glass;
 * the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, chime, clang, crackle, cry, rush, thump } from "../recipe";

/** The recipes of the spells of ice, each given the number of its variant to shift by. */
export const ice = {
	"shard-cast": (v: number): Recipe => ({
		blips: [
			...chime([86 + v, 93 + v], 0.06, 0.16, 0.4),
			rush(0, { attack: 0.02, decay: 0.12, gain: 0.5, cutoff: 4200 + v * 200, opens: 1600 }),
		],
		loudness: -13,
	}),
	"shard-flight": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.3, gain: 0.5, cutoff: 4600 + v * 200, resonance: 0.7 }),
			{ instrument: cry({ attack: 0.05, decay: 0.3, gain: 0.12, cutoff: 3000 }), pitch: 98 + v },
		],
		loudness: -20,
	}),
	"shard-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.05, 0.7, 4500, 2000),
			...[0, 0.05, 0.11, 0.2].map((at, index) => ({
				instrument: clang(0.1, 0.4 - index * 0.08),
				pitch: 92 + v + [0, 5, 2, 9][index]!,
				at,
			})),
			{ instrument: thump(0.08, 0.4, 12), pitch: 52 + v },
		],
		loudness: -11,
	}),
	"blizzard-cast": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.25,
				decay: 0.4,
				gain: 0.8,
				cutoff: 900 + v * 90,
				opens: 2600,
				resonance: 0.6,
			}),
			...chime([79 + v, 86 + v, 91 + v, 98 + v], 0.1, 0.35, 0.24),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11.5,
	}),
	"blizzard-flight": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.5,
				decay: 0.8,
				gain: 0.8,
				cutoff: 700 + v * 80,
				opens: 900,
				resonance: 0.8,
			}),
			rush(0.5, { attack: 0.4, decay: 0.7, gain: 0.5, cutoff: 1500, opens: 700, resonance: 0.8 }),
			...crackle(0.2, 9, 2, 0.12, 6000, v),
		],
		loudness: -18,
	}),
	"blizzard-impact": (v: number): Recipe => ({
		blips: [
			...crackle(0, 8, 0.4, 0.5, 4800, v),
			{ instrument: clang(0.14, 0.25), pitch: 88 + v },
			{ instrument: clang(0.14, 0.2), pitch: 95 + v, at: 0.13 },
		],
		loudness: -13,
	}),
	"ice-prison-cast": (v: number): Recipe => ({
		blips: [
			...chime(
				[62, 69, 74, 81, 86, 93].map((pitch) => pitch + v),
				0.09,
				0.7,
				0.26,
			),
			rush(0, { attack: 0.4, decay: 0.2, gain: 0.4, cutoff: 2400, opens: 3600, resonance: 0.6 }),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.45 }],
		loudness: -10,
	}),
	"ice-prison-flight": (v: number): Recipe => ({
		blips: [
			...crackle(0, 10, 1.1, 0.4, 2800, v),
			...[0, 0.24, 0.46, 0.66, 0.84].map((at, index) => ({
				instrument: clang(0.12, 0.16 + index * 0.03),
				pitch: 74 + v + index * 4,
				at,
			})),
		],
		loudness: -15,
	}),
	"ice-prison-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.45, 0.9, 17), pitch: 33 + v },
			burst(0, 0.16, 0.8, 3200, 3000),
			{ instrument: clang(0.7, 0.45), pitch: 74 + v },
			{ instrument: clang(0.6, 0.35), pitch: 81 + v, at: 0.03 },
			...crackle(0.12, 9, 1, 0.35, 5200, v),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -8,
	}),
	"ice-elemental-cast": (v: number): Recipe => ({
		blips: [
			...crackle(0, 12, 1.4, 0.35, 5600, v),
			rush(0, { attack: 0.5, decay: 0.6, gain: 0.5, cutoff: 3000 + v * 120, opens: -1800 }),
			...chime([62 + v, 69 + v, 74 + v, 81 + v], 0.2, 0.7, 0.28),
			{ instrument: thump(0.5, 0.8, 12), pitch: 33 + v, at: 1 },
			{ instrument: clang(0.7, 0.3), pitch: 76 + v, at: 1 },
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -9.5,
	}),
	"ice-elemental-flight": (v: number): Recipe => ({
		blips: [
			...crackle(0, 7, 0.7, 0.35, 4600, v),
			{ instrument: clang(0.25, 0.25), pitch: 69 + v, at: 0.1 },
		],
		loudness: -17,
	}),
	"ice-elemental-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 0.9, 16), pitch: 32 + v },
			{ instrument: clang(0.4, 0.4), pitch: 72 + v },
			...crackle(0.04, 7, 0.6, 0.35, 5000, v),
		],
		loudness: -10,
	}),
} as const;
