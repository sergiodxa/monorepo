/**
 * The sounds of the spells of earth, each when it leaves the hand, on its way and where it lands. Earth is weight;
 * the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, chime, clang, crackle, growl, rush, thump } from "../recipe";

import { after } from "./gestures";

/** The recipes of the spells of earth, each given the number of its variant to shift by. */
export const earth = {
	"rock-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.14, 0.8, 9), pitch: 40 + v },
			rush(0.02, { attack: 0.04, decay: 0.16, gain: 0.5, cutoff: 420 + v * 40, opens: 700 }),
			...crackle(0.04, 4, 0.18, 0.25, 900, v),
		],
		loudness: -12,
	}),
	"rock-flight": (v: number): Recipe => ({
		blips: [0, 0.16, 0.32].map((at, index) => ({
			instrument: thump(0.07, 0.4 - index * 0.06, 4),
			pitch: 43 + v + index,
			at,
		})),
		loudness: -20,
	}),
	"rock-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.26, 1, 18), pitch: 33 + v },
			burst(0, 0.12, 0.8, 700, 1600),
			...crackle(0.05, 8, 0.4, 0.45, 1100, v),
		],
		loudness: -9.5,
	}),
	"spikes-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: growl({ attack: 0.06, decay: 0.3, gain: 0.5, cutoff: 260 }), pitch: 32 + v },
			...crackle(0, 9, 0.4, 0.35, 800, v),
		],
		loudness: -11.5,
	}),
	"spikes-flight": (v: number): Recipe => ({
		blips: crackle(0, 8, 0.4, 0.4, 700, v),
		loudness: -19,
	}),
	"spikes-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.12, 0.8, 14), pitch: 38 + v },
			burst(0, 0.05, 0.6, 1800, 1400),
			{ instrument: clang(0.08, 0.16), pitch: 64 + v },
			...crackle(0.06, 4, 0.2, 0.3, 1000, v),
		],
		loudness: -11.5,
	}),
	"earthquake-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.9, gain: 0.6, from: -5, time: 0.4 }),
				pitch: 27 + v,
			},
			{ instrument: thump(0.5, 1, 20), pitch: 29 + v, at: 0.05 },
			{ instrument: thump(0.4, 0.8, 16), pitch: 31 + v, at: 0.32 },
			...crackle(0.05, 12, 1, 0.4, 800, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -9,
	}),
	"earthquake-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: growl({ attack: 0.25, decay: 0.5, gain: 0.4, cutoff: 220 }), pitch: 28 + v },
			{ instrument: thump(0.2, 0.4, 8), pitch: 33 + v, at: 0.2 },
			...crackle(0, 8, 0.8, 0.3, 700, v),
		],
		loudness: -17,
	}),
	"earthquake-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.5, 1, 24), pitch: 28 + v },
			burst(0, 0.2, 0.8, 400, 1500),
			...crackle(0.08, 10, 0.6, 0.45, 900, v),
		],
		loudness: -8.8,
	}),
	"golem-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.8, gain: 0.5, from: -7, time: 0.5 }),
				pitch: 29 + v,
			},
			...crackle(0, 12, 1.3, 0.4, 900, v),
			{ instrument: thump(0.5, 0.9, 16), pitch: 31 + v, at: 1 },
			...after(0.9, chime([57 + v, 64 + v], 0.12, 0.6, 0.2)),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -9,
	}),
	"golem-flight": (v: number): Recipe => ({
		blips: [
			...crackle(0, 7, 0.7, 0.35, 700, v),
			{ instrument: growl({ attack: 0.25, decay: 0.3, gain: 0.3, cutoff: 260 }), pitch: 31 + v },
		],
		loudness: -16,
	}),
	"golem-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.55, 1, 22), pitch: 29 + v },
			burst(0, 0.35, 0.8, 340, 1500),
			...crackle(0.1, 8, 0.7, 0.35, 1100, v),
		],
		loudness: -8.5,
	}),
} as const;
