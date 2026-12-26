/**
 * The sounds of the spells of lightning, each when it leaves the hand, on its way and where it lands. Lightning is a wire about to break;
 * the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, buzz, chime, growl, thump } from "../recipe";

import { after, zap } from "./gestures";

/** The recipes of the spells of lightning, each given the number of its variant to shift by. */
export const lightning = {
	"spark-cast": (v: number): Recipe => ({ blips: zap(0, 69 + v, 0.1, 0.6), loudness: -13 }),
	"spark-flight": (v: number): Recipe => ({
		blips: [0, 0.09, 0.15, 0.27, 0.34, 0.45].map((at, index) => ({
			instrument: buzz({ attack: 0.002, decay: 0.04, gain: 0.4, cutoff: 2600 }),
			pitch: 64 + v + ((index * 5) % 7),
			at,
		})),
		loudness: -20,
	}),
	"spark-impact": (v: number): Recipe => ({
		blips: [...zap(0, 57 + v, 0.18, 0.8), { instrument: thump(0.12, 0.6, 16), pitch: 47 + v }],
		loudness: -10.5,
	}),
	"chain-lightning-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.14, decay: 0.06, gain: 0.4, from: -10, time: 0.12 }),
				pitch: 64 + v,
			},
			...zap(0.3, 62 + v, 0.24, 0.8),
		],
		loudness: -10.5,
	}),
	"chain-lightning-flight": (v: number): Recipe => ({
		blips: [0, 0.18, 0.36].flatMap((at, index) => zap(at, 66 + v + index * 4, 0.12, 0.5)),
		loudness: -15,
	}),
	"chain-lightning-impact": (v: number): Recipe => ({
		blips: [
			...[0, 0.12, 0.24].flatMap((at, index) =>
				zap(at, 55 + v + index * 5, 0.16, 0.8 - index * 0.15),
			),
			{ instrument: thump(0.2, 0.7, 18), pitch: 41 + v },
		],
		loudness: -9.5,
	}),
	"storm-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: growl({ attack: 0.4, decay: 0.6, gain: 0.5, cutoff: 200 }), pitch: 31 + v },
			{
				instrument: buzz({ attack: 0.5, decay: 0.2, gain: 0.35, from: -19, time: 0.35 }),
				pitch: 67 + v,
			},
			...after(0.7, chime([74 + v, 81 + v], 0.08, 0.6, 0.22)),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -10,
	}),
	"storm-flight": (v: number): Recipe => ({
		blips: [
			burst(0, 0.9, 0.6, 200 + v * 20, 260),
			burst(0.7, 0.8, 0.5, 170, 300),
			...zap(0.4, 71 + v, 0.06, 0.12),
			...zap(1.3, 74 + v, 0.05, 0.1),
		],
		loudness: -17,
	}),
	"storm-impact": (v: number): Recipe => ({
		blips: [
			...zap(0, 50 + v, 0.3, 1),
			...zap(0.07, 57 + v, 0.2, 0.7),
			{ instrument: thump(0.6, 1, 26), pitch: 30 + v },
			burst(0.05, 0.9, 0.9, 300, 1800),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
		loudness: -7.5,
	}),
	"thunder-elemental-cast": (v: number): Recipe => ({
		blips: [
			...zap(0, 52 + v, 0.2, 0.6),
			...zap(0.4, 55 + v, 0.2, 0.7),
			...zap(0.75, 59 + v, 0.2, 0.8),
			...zap(1, 47 + v, 0.35, 1),
			{ instrument: thump(0.6, 0.9, 22), pitch: 32 + v, at: 1 },
			burst(1.05, 0.8, 0.7, 320, 1500),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -9.5,
	}),
	"thunder-elemental-flight": (v: number): Recipe => ({
		blips: [0, 0.05, 0.12, 0.17].map((at, index) => ({
			instrument: buzz({ attack: 0.002, decay: 0.05, gain: 0.45, cutoff: 2800 }),
			pitch: 66 + v + index * 4,
			at,
		})),
		loudness: -17,
	}),
	"thunder-elemental-impact": (v: number): Recipe => ({
		blips: [...zap(0, 60 + v, 0.14, 0.8), { instrument: thump(0.2, 0.6, 14), pitch: 40 + v }],
		loudness: -11,
	}),
} as const;
