/**
 * What the kings sound like: what warns of their own blows and their blows, the call each one has, and how
 * they arrive, change, tire and fall. The horn of the goblin king is the one sound nobody mistakes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KingSpecies } from "~/app/services/game/kings/kinds";

import type { Recipe } from "./recipe";

import { burst, buzz, chime, clang, crackle, cry, growl, rush, thump } from "./recipe";

/** What a king is heard doing. */
type Moment = "signal" | "attack" | "call" | "roar" | "phase" | "tired" | "fall";

/** The recipes, each given the number of its variant to shift by. */
export const kings = {
	"goblin-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.14,
					decay: 0.26,
					gain: 0.8,
					from: -6,
					time: 0.22,
					cutoff: 620,
				}),
				pitch: 47 + v,
			},
			{
				instrument: cry({ attack: 0.02, decay: 0.12, gain: 0.4, from: -5, time: 0.08 }),
				pitch: 62 + v,
				at: 0.16,
			},
		],
		loudness: -13,
	}),
	"goblin-king-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.14, gain: 0.8, cutoff: 900, opens: 1400 }),
			{ instrument: thump(0.24, 0.9, 10), pitch: 36 + v, at: 0.06 },
			burst(0.06, 0.12, 0.8, 1300, 800),
		],
		loudness: -11,
	}),
	"goblin-king-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.08, decay: 0.55, gain: 0.9, from: -3, time: 0.14 }),
				pitch: 45 + v,
			},
			{
				instrument: buzz({ attack: 0.08, decay: 0.55, gain: 0.5, from: -3, time: 0.14 }),
				pitch: 52 + v,
			},
			{
				instrument: buzz({ attack: 0.05, decay: 1, gain: 1, from: -5, time: 0.1 }),
				pitch: 52 + v,
				at: 0.7,
			},
			{
				instrument: buzz({ attack: 0.05, decay: 1, gain: 0.5, from: -5, time: 0.1 }),
				pitch: 57 + v,
				at: 0.7,
			},
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -10.5,
	}),
	"goblin-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.12, decay: 0.7, gain: 1, from: -8, time: 0.2, cutoff: 700 }),
				pitch: 46 + v,
			},
			...[0.3, 0.44, 0.58].map((at, index) => ({
				instrument: cry({ attack: 0.01, decay: 0.14, gain: 0.5, from: 5, time: 0.08 }),
				pitch: 64 - index * 2 + v,
				at,
			})),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -10.5,
	}),
	"goblin-king-phase": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 0.8, 9), pitch: 33 + v },
			{ instrument: thump(0.3, 0.8, 9), pitch: 33 + v, at: 0.34 },
			{
				instrument: growl({ attack: 0.1, decay: 0.8, gain: 1, from: -12, time: 0.3, cutoff: 800 }),
				pitch: 50 + v,
				at: 0.6,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -10,
	}),
	"goblin-king-tired": (v: number): Recipe => ({
		blips: [0, 0.42].map((at) =>
			rush(at, { attack: 0.1, decay: 0.2, gain: 0.8, cutoff: 760 + v * 40, opens: 500 }),
		),
		loudness: -14.5,
	}),
	"goblin-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.04,
					decay: 0.9,
					gain: 0.9,
					from: 12,
					time: 0.6,
					cutoff: 700,
				}),
				pitch: 40 + v,
			},
			{ instrument: thump(0.5, 1, 12), pitch: 30 + v, at: 0.9 },
			burst(0.9, 0.3, 0.8, 600, 900),
			...[1.15, 1.3, 1.4, 1.47].map((at, index) => ({
				instrument: clang(0.2, 0.4 - index * 0.07),
				pitch: 79 + v + index,
				at,
			})),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.25 }],
		loudness: -10,
	}),
	"lich-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.2, decay: 0.28, gain: 0.6, from: -7, time: 0.3, cutoff: 900 }),
				pitch: 55 + v,
			},
			...crackle(0.05, 6, 0.35, 0.3, 2600, v),
		],
		loudness: -13,
	}),
	"lich-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.01, decay: 0.3, gain: 0.8, from: 9, time: 0.16, cutoff: 1900 }),
				pitch: 58 + v,
			},
			burst(0, 0.14, 0.7, 2200, 900),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -11.5,
	}),
	"lich-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.5, decay: 0.9, gain: 0.7, from: -12, time: 0.8, cutoff: 800 }),
				pitch: 50 + v,
			},
			{
				instrument: cry({ attack: 0.5, decay: 0.9, gain: 0.5, from: -12, time: 0.8, cutoff: 1100 }),
				pitch: 56 + v,
			},
			...crackle(0.5, 16, 1, 0.6, 1800, v),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -11,
	}),
	"lich-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.9, gain: 0.8, from: -7, time: 0.4, cutoff: 520 }),
				pitch: 38 + v,
			},
			{
				instrument: cry({ attack: 0.3, decay: 0.8, gain: 0.5, from: 6, time: 0.6, cutoff: 1000 }),
				pitch: 62 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.85, mix: 0.4 }],
		loudness: -10.5,
	}),
	"lich-phase": (v: number): Recipe => ({
		blips: [
			...chime([50 + v, 49 + v, 43 + v], 0.22, 0.7, 0.8),
			...crackle(0.3, 18, 0.9, 0.7, 1300, v),
			{ instrument: thump(0.5, 0.9, 10), pitch: 29 + v, at: 0.66 },
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -10,
	}),
	"lich-tired": (v: number): Recipe => ({
		blips: [0, 0.55].map((at) =>
			rush(at, { attack: 0.2, decay: 0.3, gain: 0.7, cutoff: 1500 + v * 60, resonance: 0.6 }),
		),
		loudness: -15,
	}),
	"lich-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.03, decay: 1.2, gain: 0.8, from: 14, time: 0.9, cutoff: 1300 }),
				pitch: 48 + v,
			},
			...crackle(0.7, 22, 0.8, 0.8, 2100, v),
			{ instrument: clang(0.5, 0.4), pitch: 70 + v, at: 1.5 },
		],
		effects: [{ type: "reverb", size: 0.85, mix: 0.4 }],
		loudness: -10,
	}),
	"rat-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.1,
					gain: 0.7,
					from: -4,
					time: 0.06,
					cutoff: 3200,
				}),
				pitch: 76 + v,
			},
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.12,
					gain: 0.6,
					from: 5,
					time: 0.08,
					cutoff: 3200,
				}),
				pitch: 79 + v,
				at: 0.13,
			},
		],
		loudness: -15,
	}),
	"rat-king-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.12, gain: 0.7, cutoff: 1500, opens: 2200 }),
			burst(0.06, 0.05, 0.9, 3400, 2200),
			{ instrument: clang(0.08, 0.3), pitch: 74 + v, at: 0.07 },
		],
		loudness: -13,
	}),
	"rat-king-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.1, decay: 0.8, gain: 0.8, from: -9, time: 0.5, cutoff: 3400 }),
				pitch: 81 + v,
			},
			{
				instrument: cry({ attack: 0.1, decay: 0.8, gain: 0.4, from: -9, time: 0.5, cutoff: 2600 }),
				pitch: 74 + v,
			},
			...crackle(0.45, 26, 1.1, 0.5, 2900, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -13,
	}),
	"rat-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.5,
					gain: 0.7,
					from: -5,
					time: 0.2,
					cutoff: 1100,
				}),
				pitch: 55 + v,
			},
			{
				instrument: cry({ attack: 0.08, decay: 0.6, gain: 0.7, from: 7, time: 0.35, cutoff: 3000 }),
				pitch: 77 + v,
				at: 0.08,
			},
		],
		loudness: -12.5,
	}),
	"rat-king-phase": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.05,
					decay: 0.7,
					gain: 0.8,
					from: 10,
					time: 0.45,
					cutoff: 3200,
				}),
				pitch: 72 + v,
			},
			{ instrument: thump(0.4, 0.8, 9), pitch: 34 + v, at: 0.4 },
			...crackle(0.35, 24, 0.9, 0.7, 1700, v),
		],
		loudness: -12,
	}),
	"rat-king-tired": (v: number): Recipe => ({
		blips: [0, 0.24, 0.48].map((at) =>
			rush(at, { attack: 0.06, decay: 0.12, gain: 0.6, cutoff: 2300 + v * 80 }),
		),
		loudness: -16,
	}),
	"rat-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.02, decay: 1, gain: 0.8, from: 12, time: 0.7, cutoff: 3000 }),
				pitch: 69 + v,
			},
			{ instrument: thump(0.3, 0.8, 9), pitch: 36 + v, at: 0.62 },
			...chime([84 + v, 79 + v, 76 + v], 0.09, 0.4, 0.4),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -11.5,
	}),
	"slime-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.3, gain: 0.7, from: 8, time: 0.4, cutoff: 480 }),
				pitch: 36 + v,
			},
			rush(0.05, { attack: 0.2, decay: 0.2, gain: 0.5, cutoff: 420, opens: 200 }),
		],
		loudness: -12.5,
	}),
	"slime-king-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.34, 1, 14), pitch: 32 + v },
			rush(0.02, { attack: 0.01, decay: 0.22, gain: 0.8, cutoff: 700, opens: -500 }),
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.16,
					gain: 0.35,
					from: -14,
					time: 0.12,
					cutoff: 900,
				}),
				pitch: 55 + v,
				at: 0.08,
			},
		],
		loudness: -11.5,
	}),
	"slime-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.9, gain: 0.9, from: -9, time: 0.6, cutoff: 420 }),
				pitch: 33 + v,
			},
			...[0.1, 0.24, 0.35, 0.52, 0.6].map((at, index) => ({
				instrument: cry({
					attack: 0.01,
					decay: 0.09,
					gain: 0.35,
					from: -10,
					time: 0.06,
					cutoff: 1200,
				}),
				pitch: 58 + v + index * 2,
				at,
			})),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -11,
	}),
	"slime-king-phase": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.5, 1, 12), pitch: 30 + v },
			rush(0, { attack: 0.02, decay: 0.5, gain: 0.8, cutoff: 900, opens: -700 }),
			...[0.12, 0.2, 0.3, 0.36, 0.48, 0.56].map((at, index) => ({
				instrument: cry({
					attack: 0.01,
					decay: 0.08,
					gain: 0.4,
					from: -12,
					time: 0.05,
					cutoff: 1400,
				}),
				pitch: 62 + v + (index % 3) * 3,
				at,
			})),
		],
		loudness: -11,
	}),
	"slime-king-tired": (v: number): Recipe => ({
		blips: [0, 0.4].map((at) => ({
			instrument: growl({ attack: 0.14, decay: 0.2, gain: 0.5, from: 3, time: 0.2, cutoff: 380 }),
			pitch: 38 + v,
			at,
		})),
		loudness: -16,
	}),
	"slime-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.02, decay: 0.9, gain: 0.6, from: 16, time: 0.7, cutoff: 900 }),
				pitch: 46 + v,
			},
			{ instrument: thump(0.4, 0.9, 12), pitch: 32 + v, at: 0.5 },
			rush(0.5, { attack: 0.01, decay: 0.6, gain: 0.7, cutoff: 800, opens: -600 }),
			{ instrument: clang(0.5, 0.35), pitch: 72 + v, at: 0.9 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -10.5,
	}),
	"wasp-queen-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({
					attack: 0.12,
					decay: 0.24,
					gain: 0.7,
					from: -6,
					time: 0.2,
					cutoff: 2200,
				}),
				pitch: 62 + v,
			},
		],
		loudness: -14,
	}),
	"wasp-queen-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({
					attack: 0.01,
					decay: 0.18,
					gain: 0.8,
					from: 8,
					time: 0.12,
					cutoff: 2600,
				}),
				pitch: 70 + v,
			},
			rush(0.02, { attack: 0.01, decay: 0.12, gain: 0.6, cutoff: 2400, opens: 1800 }),
		],
		loudness: -13,
	}),
	"wasp-queen-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.3, decay: 1.1, gain: 0.9, from: -5, time: 0.6, cutoff: 2000 }),
				pitch: 57 + v,
			},
			{
				instrument: buzz({ attack: 0.3, decay: 1.1, gain: 0.5, from: -5, time: 0.6, cutoff: 2600 }),
				pitch: 64 + v,
			},
			{
				instrument: buzz({ attack: 0.2, decay: 0.8, gain: 0.5, from: -7, time: 0.4, cutoff: 3000 }),
				pitch: 69 + v,
				at: 0.5,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -12.5,
	}),
	"wasp-queen-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.1, decay: 0.9, gain: 0.9, from: -7, time: 0.4, cutoff: 1600 }),
				pitch: 50 + v,
			},
			{
				instrument: cry({ attack: 0.05, decay: 0.6, gain: 0.5, from: 6, time: 0.3, cutoff: 3000 }),
				pitch: 74 + v,
				at: 0.1,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -12,
	}),
	"wasp-queen-phase": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.05, decay: 0.9, gain: 1, from: 12, time: 0.5, cutoff: 2200 }),
				pitch: 52 + v,
			},
			{
				instrument: buzz({
					attack: 0.05,
					decay: 0.8,
					gain: 0.7,
					from: 12,
					time: 0.5,
					cutoff: 2600,
				}),
				pitch: 59 + v,
				at: 0.2,
			},
			{ instrument: thump(0.3, 0.9, 10), pitch: 34 + v, at: 0.4 },
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -11.5,
	}),
	"wasp-queen-tired": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.1, decay: 0.2, gain: 0.5, from: 3, time: 0.2, cutoff: 1200 }),
				pitch: 52 + v,
			},
			{
				instrument: buzz({ attack: 0.1, decay: 0.2, gain: 0.5, from: 3, time: 0.2, cutoff: 1200 }),
				pitch: 50 + v,
				at: 0.36,
			},
		],
		loudness: -16,
	}),
	"wasp-queen-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({
					attack: 0.02,
					decay: 1.2,
					gain: 0.9,
					from: 14,
					time: 0.9,
					cutoff: 2200,
				}),
				pitch: 62 + v,
			},
			{ instrument: thump(0.3, 0.9, 10), pitch: 34 + v, at: 1 },
			...chime([88 + v, 84 + v, 79 + v], 0.1, 0.4, 0.35),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -11.5,
	}),
	"toad-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.1,
					decay: 0.2,
					gain: 0.8,
					from: -5,
					time: 0.12,
					cutoff: 520,
				}),
				pitch: 34 + v,
			},
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.18,
					gain: 0.8,
					from: -5,
					time: 0.1,
					cutoff: 560,
				}),
				pitch: 36 + v,
				at: 0.2,
			},
		],
		loudness: -12.5,
	}),
	"toad-king-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 14), pitch: 29 + v },
			burst(0.02, 0.2, 0.8, 700, 600),
			rush(0.05, { attack: 0.01, decay: 0.2, gain: 0.6, cutoff: 600, opens: -300 }),
		],
		loudness: -10.5,
	}),
	"toad-king-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.12, decay: 0.5, gain: 1, from: -7, time: 0.2, cutoff: 480 }),
				pitch: 31 + v,
			},
			{
				instrument: growl({ attack: 0.1, decay: 0.6, gain: 1, from: -7, time: 0.2, cutoff: 560 }),
				pitch: 34 + v,
				at: 0.5,
			},
			{
				instrument: buzz({ attack: 0.1, decay: 0.5, gain: 0.4, from: -7, time: 0.2, cutoff: 700 }),
				pitch: 46 + v,
				at: 0.5,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10.5,
	}),
	"toad-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 1, gain: 1, from: -9, time: 0.5, cutoff: 520 }),
				pitch: 29 + v,
			},
			{
				instrument: buzz({ attack: 0.2, decay: 0.9, gain: 0.4, from: -9, time: 0.5, cutoff: 700 }),
				pitch: 41 + v,
				at: 0.1,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10.5,
	}),
	"toad-king-phase": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 12), pitch: 28 + v },
			{ instrument: thump(0.4, 1, 12), pitch: 28 + v, at: 0.36 },
			{
				instrument: growl({ attack: 0.08, decay: 0.8, gain: 1, from: -10, time: 0.3, cutoff: 640 }),
				pitch: 36 + v,
				at: 0.7,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10,
	}),
	"toad-king-tired": (): Recipe => ({
		blips: [
			rush(0, { attack: 0.14, decay: 0.26, gain: 0.8, cutoff: 520, opens: 300 }),
			rush(0.5, { attack: 0.14, decay: 0.26, gain: 0.8, cutoff: 500, opens: 300 }),
		],
		loudness: -14.5,
	}),
	"toad-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.04,
					decay: 1.1,
					gain: 0.9,
					from: 12,
					time: 0.8,
					cutoff: 560,
				}),
				pitch: 34 + v,
			},
			{ instrument: thump(0.6, 1, 12), pitch: 26 + v, at: 1 },
			burst(1, 0.4, 0.8, 520, 700),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10,
	}),
	"triton-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.14,
					decay: 0.26,
					gain: 0.7,
					from: -4,
					time: 0.2,
					cutoff: 700,
				}),
				pitch: 43 + v,
			},
			rush(0.05, { attack: 0.1, decay: 0.2, gain: 0.4, cutoff: 1100, opens: 600 }),
		],
		loudness: -13.5,
	}),
	"triton-king-attack": (): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.3, gain: 0.9, cutoff: 900, opens: 1300 }),
			burst(0.05, 0.24, 0.7, 1500, -600),
		],
		effects: [{ type: "reverb", size: 0.3, mix: 0.28 }],
		loudness: -11.5,
	}),
	"triton-king-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.2, decay: 0.9, gain: 0.9, from: -2, time: 0.3, cutoff: 900 }),
				pitch: 43 + v,
			},
			{
				instrument: buzz({ attack: 0.2, decay: 0.9, gain: 0.5, from: -2, time: 0.3, cutoff: 1200 }),
				pitch: 50 + v,
			},
			{
				instrument: buzz({
					attack: 0.15,
					decay: 1.1,
					gain: 0.9,
					from: -2,
					time: 0.3,
					cutoff: 1100,
				}),
				pitch: 48 + v,
				at: 0.7,
			},
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.28 }],
		loudness: -11,
	}),
	"triton-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.8, gain: 0.9, from: -6, time: 0.3, cutoff: 760 }),
				pitch: 41 + v,
			},
			rush(0.1, { attack: 0.3, decay: 0.8, gain: 0.7, cutoff: 700, opens: 900 }),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.28 }],
		loudness: -10.5,
	}),
	"triton-king-phase": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.4, decay: 0.9, gain: 1, cutoff: 600, opens: 1500 }),
			{ instrument: thump(0.5, 1, 10), pitch: 31 + v, at: 0.5 },
			{
				instrument: growl({ attack: 0.1, decay: 0.7, gain: 0.8, from: -8, time: 0.3, cutoff: 800 }),
				pitch: 45 + v,
				at: 0.6,
			},
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.28 }],
		loudness: -10,
	}),
	"triton-king-tired": (): Recipe => ({
		blips: [
			rush(0, { attack: 0.16, decay: 0.26, gain: 0.7, cutoff: 900, opens: 300 }),
			rush(0.5, { attack: 0.16, decay: 0.26, gain: 0.7, cutoff: 860, opens: 300 }),
		],
		loudness: -15,
	}),
	"triton-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.04, decay: 1, gain: 0.8, from: 12, time: 0.7, cutoff: 800 }),
				pitch: 45 + v,
			},
			rush(0.7, { attack: 0.1, decay: 0.9, gain: 1, cutoff: 800, opens: -400 }),
			{ instrument: clang(0.6, 0.4), pitch: 74 + v, at: 1.3 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.28 }],
		loudness: -10,
	}),
	"orc-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.08,
					decay: 0.3,
					gain: 0.9,
					from: -5,
					time: 0.12,
					cutoff: 680,
				}),
				pitch: 41 + v,
			},
		],
		loudness: -12.5,
	}),
	"orc-king-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.16, gain: 0.9, cutoff: 800, opens: 1200 }),
			{ instrument: thump(0.3, 1, 10), pitch: 32 + v, at: 0.08 },
			{ instrument: clang(0.2, 0.5), pitch: 58 + v, at: 0.09 },
		],
		loudness: -10.5,
	}),
	"orc-king-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.1, decay: 1.1, gain: 1, from: -8, time: 0.3, cutoff: 900 }),
				pitch: 45 + v,
			},
			{
				instrument: growl({ attack: 0.1, decay: 1.1, gain: 0.8, from: -8, time: 0.3, cutoff: 620 }),
				pitch: 38 + v,
			},
			{ instrument: thump(0.3, 0.9, 10), pitch: 30 + v, at: 0.9 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10,
	}),
	"orc-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.12, decay: 1, gain: 1, from: -6, time: 0.3, cutoff: 800 }),
				pitch: 39 + v,
			},
			{ instrument: clang(0.3, 0.5), pitch: 55 + v, at: 0.2 },
			{ instrument: clang(0.3, 0.5), pitch: 55 + v, at: 0.5 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10,
	}),
	"orc-king-phase": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 0.9, 10), pitch: 30 + v },
			{ instrument: thump(0.3, 0.9, 10), pitch: 30 + v, at: 0.26 },
			{ instrument: thump(0.3, 0.9, 10), pitch: 30 + v, at: 0.52 },
			{
				instrument: growl({ attack: 0.08, decay: 0.9, gain: 1, from: -12, time: 0.3, cutoff: 950 }),
				pitch: 46 + v,
				at: 0.7,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10,
	}),
	"orc-king-tired": (): Recipe => ({
		blips: [
			rush(0, { attack: 0.12, decay: 0.24, gain: 0.9, cutoff: 640, opens: 300 }),
			rush(0.46, { attack: 0.12, decay: 0.24, gain: 0.9, cutoff: 620, opens: 300 }),
		],
		loudness: -14,
	}),
	"orc-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.04, decay: 1, gain: 1, from: 10, time: 0.7, cutoff: 760 }),
				pitch: 41 + v,
			},
			{ instrument: thump(0.6, 1, 12), pitch: 27 + v, at: 0.9 },
			{ instrument: clang(0.6, 0.6), pitch: 62 + v, at: 1.1 },
			{ instrument: clang(0.4, 0.4), pitch: 66 + v, at: 1.3 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.28 }],
		loudness: -10,
	}),
	"imp-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.12,
					gain: 0.7,
					from: -5,
					time: 0.06,
					cutoff: 2200,
				}),
				pitch: 66 + v,
			},
			...crackle(0.05, 6, 0.3, 0.4, 2400, v),
		],
		loudness: -14,
	}),
	"imp-king-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.34, gain: 0.9, cutoff: 1300, opens: 1600 }),
			...crackle(0.04, 10, 0.4, 0.5, 2000, v),
		],
		loudness: -12,
	}),
	"imp-king-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.8,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 72 + v,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.8,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 70 + v,
				at: 0.15,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.8,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 68 + v,
				at: 0.3,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.8,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 66 + v,
				at: 0.45,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.8,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 64 + v,
				at: 0.6,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.8,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 62 + v,
				at: 0.75,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.8,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 60 + v,
				at: 0.9,
			},
			{
				instrument: growl({ attack: 0.1, decay: 0.9, gain: 0.4, from: -3, time: 0.2, cutoff: 900 }),
				pitch: 52 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -12,
	}),
	"imp-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.6,
					gain: 0.8,
					from: -8,
					time: 0.2,
					cutoff: 1000,
				}),
				pitch: 50 + v,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.7,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 74 + v,
				at: 0.4,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.7,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 72 + v,
				at: 0.54,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.7,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 70 + v,
				at: 0.68,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.13,
					gain: 0.7,
					from: 4,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 68 + v,
				at: 0.82,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -11.5,
	}),
	"imp-king-phase": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.3, decay: 0.8, gain: 1, cutoff: 1000, opens: 2200 }),
			...crackle(0.2, 22, 0.9, 0.6, 1900, v),
			{
				instrument: cry({ attack: 0.05, decay: 0.6, gain: 0.7, from: -9, time: 0.3, cutoff: 2400 }),
				pitch: 69 + v,
				at: 0.4,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -11,
	}),
	"imp-king-tired": (): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.18, gain: 0.7, cutoff: 1500, opens: 300 }),
			rush(0.34, { attack: 0.08, decay: 0.18, gain: 0.7, cutoff: 1450, opens: 300 }),
		],
		loudness: -15.5,
	}),
	"imp-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.02, decay: 1, gain: 0.8, from: 14, time: 0.8, cutoff: 2200 }),
				pitch: 68 + v,
			},
			...crackle(0.6, 24, 1, 0.7, 1700, v),
			rush(0.7, { attack: 0.1, decay: 0.8, gain: 0.7, cutoff: 1100, opens: -500 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -11,
	}),
	"wight-king-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.4, 0.5), pitch: 50 + v },
			rush(0.05, { attack: 0.2, decay: 0.2, gain: 0.5, cutoff: 1800, opens: 400 }),
		],
		effects: [{ type: "reverb", size: 0.3, mix: 0.28 }],
		loudness: -13.5,
	}),
	"wight-king-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.04, decay: 0.24, gain: 0.9, cutoff: 1000, opens: 900 }),
			{ instrument: clang(0.5, 0.6), pitch: 62 + v, at: 0.08 },
			...crackle(0.1, 8, 0.3, 0.5, 3200, v),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.28 }],
		loudness: -11,
	}),
	"wight-king-call": (v: number): Recipe => ({
		blips: [
			...chime([43 + v, 43 + v], 0.6, 1.4, 0.9),
			{
				instrument: cry({ attack: 0.6, decay: 1, gain: 0.5, from: -5, time: 0.8, cutoff: 900 }),
				pitch: 55 + v,
				at: 0.1,
			},
			...crackle(0.6, 14, 0.9, 0.4, 3000, v),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.28 }],
		loudness: -10.5,
	}),
	"wight-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 1.1, gain: 0.9, from: -5, time: 0.5, cutoff: 480 }),
				pitch: 34 + v,
			},
			...chime([50 + v], 0.1, 1.4, 0.6),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.28 }],
		loudness: -10.5,
	}),
	"wight-king-phase": (v: number): Recipe => ({
		blips: [
			...crackle(0, 20, 0.7, 0.8, 2800, v),
			{ instrument: clang(0.8, 0.7), pitch: 48 + v, at: 0.3 },
			{ instrument: thump(0.5, 1, 10), pitch: 27 + v, at: 0.7 },
			{
				instrument: growl({ attack: 0.2, decay: 0.8, gain: 0.8, from: -7, time: 0.3, cutoff: 560 }),
				pitch: 38 + v,
				at: 0.7,
			},
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.28 }],
		loudness: -10,
	}),
	"wight-king-tired": (): Recipe => ({
		blips: [
			rush(0, { attack: 0.24, decay: 0.34, gain: 0.7, cutoff: 1300, opens: 200 }),
			rush(0.62, { attack: 0.24, decay: 0.34, gain: 0.7, cutoff: 1250, opens: 200 }),
		],
		effects: [{ type: "reverb", size: 0.3, mix: 0.28 }],
		loudness: -15,
	}),
	"wight-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 1.2,
					gain: 0.8,
					from: 10,
					time: 0.9,
					cutoff: 520,
				}),
				pitch: 38 + v,
			},
			{ instrument: clang(0.4, 0.6), pitch: 56 + v, at: 0.8 },
			{ instrument: clang(0.4, 0.5), pitch: 59 + v, at: 0.97 },
			{ instrument: clang(0.4, 0.39999999999999997), pitch: 62 + v, at: 1.14 },
			{ instrument: clang(0.4, 0.29999999999999993), pitch: 65 + v, at: 1.31 },
			...crackle(1, 24, 0.9, 0.7, 3000, v),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.28 }],
		loudness: -10,
	}),
	"harpy-queen-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.06,
					decay: 0.2,
					gain: 0.7,
					from: -4,
					time: 0.14,
					cutoff: 2600,
				}),
				pitch: 74 + v,
			},
			rush(0.05, { attack: 0.1, decay: 0.16, gain: 0.5, cutoff: 1500, opens: 900 }),
		],
		loudness: -14,
	}),
	"harpy-queen-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.9, cutoff: 1500, opens: 2600 }),
			{
				instrument: cry({ attack: 0.01, decay: 0.16, gain: 0.6, from: 7, time: 0.1, cutoff: 3200 }),
				pitch: 81 + v,
				at: 0.04,
			},
		],
		loudness: -12,
	}),
	"harpy-queen-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.08,
					decay: 0.4,
					gain: 0.9,
					from: -5,
					time: 0.16,
					cutoff: 2800,
				}),
				pitch: 76 + v,
			},
			{
				instrument: cry({ attack: 0.06, decay: 0.34, gain: 0.9, from: 5, time: 0.2, cutoff: 3000 }),
				pitch: 81 + v,
				at: 0.38,
			},
			{
				instrument: cry({ attack: 0.08, decay: 0.9, gain: 0.9, from: 8, time: 0.5, cutoff: 3200 }),
				pitch: 88 + v,
				at: 0.7,
			},
			rush(0.2, { attack: 0.3, decay: 0.8, gain: 0.4, cutoff: 1200, opens: 1400 }),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -12.5,
	}),
	"harpy-queen-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.05, decay: 1, gain: 1, from: 10, time: 0.6, cutoff: 3400 }),
				pitch: 84 + v,
			},
			{
				instrument: buzz({
					attack: 0.05,
					decay: 0.8,
					gain: 0.35,
					from: 8,
					time: 0.5,
					cutoff: 3000,
				}),
				pitch: 72 + v,
				at: 0.05,
			},
			rush(0, { attack: 0.1, decay: 0.8, gain: 0.6, cutoff: 1400, opens: 2400 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -12,
	}),
	"harpy-queen-phase": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.04,
					decay: 0.7,
					gain: 0.9,
					from: -12,
					time: 0.4,
					cutoff: 3000,
				}),
				pitch: 72 + v,
			},
			{
				instrument: cry({ attack: 0.03, decay: 0.9, gain: 1, from: 6, time: 0.4, cutoff: 3400 }),
				pitch: 84 + v,
				at: 0.4,
			},
			rush(0.3, { attack: 0.1, decay: 0.7, gain: 0.8, cutoff: 1100, opens: 2600 }),
			{ instrument: thump(0.3, 0.9, 10), pitch: 36 + v, at: 0.4 },
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -11.5,
	}),
	"harpy-queen-tired": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.14, decay: 0.2, gain: 0.7, cutoff: 1300, opens: 300 }),
			rush(0.4, { attack: 0.14, decay: 0.22, gain: 0.6, cutoff: 1200, opens: 300 }),
			{
				instrument: cry({ attack: 0.1, decay: 0.2, gain: 0.25, from: 3, time: 0.2, cutoff: 1500 }),
				pitch: 67 + v,
				at: 0.1,
			},
		],
		loudness: -16,
	}),
	"harpy-queen-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.03, decay: 1.1, gain: 0.9, from: 14, time: 0.9, cutoff: 3000 }),
				pitch: 84 + v,
			},
			rush(0.5, { attack: 0.2, decay: 0.6, gain: 0.7, cutoff: 1400, opens: 600 }),
			{ instrument: thump(0.3, 0.9, 10), pitch: 34 + v, at: 1.05 },
			...chime([91 + v, 86 + v, 81 + v], 0.1, 0.4, 0.35),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -11.5,
	}),
	"lamia-queen-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.16, decay: 0.2, gain: 0.8, cutoff: 4200, opens: 1600 }),
			...crackle(0.05, 9, 0.22, 0.6, 4800, v),
		],
		loudness: -14,
	}),
	"lamia-queen-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.9, cutoff: 1000, opens: 1900 }),
			{ instrument: thump(0.26, 0.9, 10), pitch: 38 + v, at: 0.08 },
			burst(0.09, 0.12, 0.7, 1500, 700),
		],
		loudness: -11.5,
	}),
	"lamia-queen-call": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.3, decay: 0.8, gain: 0.9, cutoff: 4600, opens: 2000 }),
			...crackle(0, 30, 1.1, 0.7, 5200, v),
			{
				instrument: cry({ attack: 0.2, decay: 0.9, gain: 0.5, from: -3, time: 0.5, cutoff: 1600 }),
				pitch: 64 + v,
				at: 0.2,
			},
			{
				instrument: cry({ attack: 0.2, decay: 0.8, gain: 0.4, from: -4, time: 0.4, cutoff: 1700 }),
				pitch: 67 + v,
				at: 0.6,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -13,
	}),
	"lamia-queen-roar": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.12, decay: 1, gain: 1, cutoff: 3800, opens: 2400 }),
			{
				instrument: growl({ attack: 0.1, decay: 0.8, gain: 0.7, from: -6, time: 0.4, cutoff: 700 }),
				pitch: 45 + v,
				at: 0.1,
			},
			...crackle(0.1, 18, 0.7, 0.6, 5000, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -11.5,
	}),
	"lamia-queen-phase": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.6, gain: 1, cutoff: 3400, opens: 2600 }),
			...crackle(0, 34, 0.9, 0.9, 5400, v),
			{ instrument: thump(0.4, 0.9, 10), pitch: 33 + v, at: 0.5 },
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.7,
					gain: 0.8,
					from: -8,
					time: 0.3,
					cutoff: 760,
				}),
				pitch: 43 + v,
				at: 0.5,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -11,
	}),
	"lamia-queen-tired": (): Recipe => ({
		blips: [
			rush(0, { attack: 0.2, decay: 0.3, gain: 0.6, cutoff: 3000, opens: 300 }),
			rush(0.56, { attack: 0.2, decay: 0.3, gain: 0.5, cutoff: 2800, opens: 300 }),
		],
		effects: [{ type: "reverb", size: 0.3, mix: 0.28 }],
		loudness: -15.5,
	}),
	"lamia-queen-fall": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 1.2, gain: 0.9, cutoff: 3800, opens: 500 }),
			{
				instrument: cry({ attack: 0.05, decay: 1, gain: 0.6, from: 12, time: 0.8, cutoff: 1700 }),
				pitch: 62 + v,
			},
			{ instrument: thump(0.4, 1, 10), pitch: 31 + v, at: 1 },
			{ instrument: clang(0.4, 0.4), pitch: 66 + v, at: 1.1 },
			...crackle(1.1, 16, 0.7, 0.5, 4600, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.28 }],
		loudness: -11,
	}),
	"lizardman-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.1,
					decay: 0.22,
					gain: 0.8,
					from: -4,
					time: 0.16,
					cutoff: 760,
				}),
				pitch: 43 + v,
			},
			...crackle(0.04, 6, 0.16, 0.5, 2400, v),
		],
		loudness: -13,
	}),
	"lizardman-king-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.15, gain: 0.9, cutoff: 1300, opens: 2000 }),
			{ instrument: thump(0.2, 0.9, 10), pitch: 37 + v, at: 0.06 },
			{ instrument: clang(0.16, 0.4), pitch: 68 + v, at: 0.06 },
		],
		loudness: -11.5,
	}),
	"lizardman-king-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.16, decay: 0.9, gain: 1, from: -5, time: 0.4, cutoff: 620 }),
				pitch: 36 + v,
			},
			{
				instrument: growl({
					attack: 0.16,
					decay: 0.8,
					gain: 0.6,
					from: -5,
					time: 0.4,
					cutoff: 820,
				}),
				pitch: 43 + v,
				at: 0.12,
			},
			{ instrument: thump(0.3, 0.9, 10), pitch: 34 + v, at: 0.55 },
			{ instrument: thump(0.3, 0.9, 10), pitch: 34 + v, at: 0.75 },
			{ instrument: thump(0.3, 1, 10), pitch: 34 + v, at: 0.95 },
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -11.5,
	}),
	"lizardman-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.08, decay: 1, gain: 1, from: -6, time: 0.4, cutoff: 820 }),
				pitch: 38 + v,
			},
			{
				instrument: growl({
					attack: 0.08,
					decay: 0.8,
					gain: 0.6,
					from: -6,
					time: 0.4,
					cutoff: 960,
				}),
				pitch: 45 + v,
				at: 0.06,
			},
			...crackle(0.2, 16, 0.6, 0.6, 2600, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10.5,
	}),
	"lizardman-king-phase": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.4, 0.7), pitch: 60 + v, at: 0 },
			{ instrument: clang(0.4, 0.7), pitch: 60 + v, at: 0.22 },
			{
				instrument: growl({ attack: 0.05, decay: 0.9, gain: 1, from: -9, time: 0.4, cutoff: 900 }),
				pitch: 40 + v,
				at: 0.4,
			},
			{ instrument: thump(0.5, 1, 10), pitch: 30 + v, at: 0.4 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10.5,
	}),
	"lizardman-king-tired": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.18,
					decay: 0.24,
					gain: 0.5,
					from: 2,
					time: 0.2,
					cutoff: 480,
				}),
				pitch: 36 + v,
			},
			{
				instrument: growl({
					attack: 0.18,
					decay: 0.26,
					gain: 0.5,
					from: 2,
					time: 0.2,
					cutoff: 460,
				}),
				pitch: 34 + v,
				at: 0.54,
			},
		],
		loudness: -15,
	}),
	"lizardman-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.04,
					decay: 1.2,
					gain: 0.9,
					from: 12,
					time: 0.9,
					cutoff: 760,
				}),
				pitch: 43 + v,
			},
			{ instrument: clang(0.5, 0.6), pitch: 62 + v, at: 0.95 },
			{ instrument: thump(0.5, 1, 10), pitch: 29 + v, at: 1 },
			{ instrument: clang(0.3, 0.4), pitch: 67 + v, at: 1.2 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.28 }],
		loudness: -10.5,
	}),
	"oni-king-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.16,
					decay: 0.28,
					gain: 0.9,
					from: -5,
					time: 0.22,
					cutoff: 520,
				}),
				pitch: 35 + v,
			},
			rush(0.1, { attack: 0.16, decay: 0.12, gain: 0.5, cutoff: 700, opens: 500 }),
		],
		loudness: -12.5,
	}),
	"oni-king-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.9, cutoff: 700, opens: 1500 }),
			{ instrument: thump(0.5, 1, 10), pitch: 27 + v, at: 0.09 },
			burst(0.09, 0.26, 1, 900, 700),
			...crackle(0.12, 12, 0.4, 0.7, 1700, v),
		],
		effects: [{ type: "reverb", size: 0.3, mix: 0.28 }],
		loudness: -10,
	}),
	"oni-king-call": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.03, decay: 0.2, gain: 1, from: 4, time: 0.12, cutoff: 760 }),
				pitch: 42 + v,
			},
			{
				instrument: growl({ attack: 0.03, decay: 0.2, gain: 1, from: 4, time: 0.12, cutoff: 740 }),
				pitch: 41 + v,
				at: 0.26,
			},
			{
				instrument: growl({ attack: 0.03, decay: 0.2, gain: 1, from: 4, time: 0.12, cutoff: 720 }),
				pitch: 39 + v,
				at: 0.52,
			},
			{
				instrument: growl({ attack: 0.04, decay: 0.8, gain: 1, from: 5, time: 0.5, cutoff: 680 }),
				pitch: 36 + v,
				at: 0.78,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.28 }],
		loudness: -11,
	}),
	"oni-king-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.12, decay: 1.3, gain: 1, from: -7, time: 0.5, cutoff: 640 }),
				pitch: 33 + v,
			},
			{
				instrument: growl({ attack: 0.12, decay: 1, gain: 0.6, from: -7, time: 0.5, cutoff: 820 }),
				pitch: 40 + v,
				at: 0.08,
			},
			{ instrument: thump(0.6, 0.9, 10), pitch: 26 + v, at: 0.1 },
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.28 }],
		loudness: -10,
	}),
	"oni-king-phase": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 10), pitch: 26 + v, at: 0 },
			{ instrument: thump(0.4, 1, 10), pitch: 26 + v, at: 0.3 },
			{ instrument: thump(0.7, 1, 10), pitch: 24 + v, at: 0.6 },
			{
				instrument: growl({ attack: 0.05, decay: 1, gain: 1, from: -9, time: 0.4, cutoff: 860 }),
				pitch: 38 + v,
				at: 0.6,
			},
			...crackle(0.62, 22, 0.8, 0.8, 1800, v),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.28 }],
		loudness: -9.5,
	}),
	"oni-king-tired": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.24, decay: 0.34, gain: 0.8, cutoff: 800, opens: 200 }),
			rush(0.66, { attack: 0.24, decay: 0.36, gain: 0.8, cutoff: 760, opens: 200 }),
			{
				instrument: growl({ attack: 0.2, decay: 0.3, gain: 0.35, from: 2, time: 0.2, cutoff: 420 }),
				pitch: 31 + v,
				at: 0.1,
			},
		],
		loudness: -14,
	}),
	"oni-king-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.05, decay: 1.4, gain: 1, from: 12, time: 1.1, cutoff: 620 }),
				pitch: 38 + v,
			},
			{ instrument: thump(0.8, 1, 10), pitch: 24 + v, at: 1.1 },
			burst(1.1, 0.5, 1, 700, 600),
			...crackle(1.15, 26, 1, 0.8, 1700, v),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.28 }],
		loudness: -9.5,
	}),
} satisfies Record<
	Exclude<`${KingSpecies}-${Moment}`, "slime-king-call">,
	(variant: number) => Recipe
>;
