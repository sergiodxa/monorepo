/**
 * What each foe sounds like before it strikes and as it does. A signal always starts on its loudest
 * edge or climbs to it, and an attack comes down, so with the screen full the ear still knows which is
 * which. Bosses roar, change, tire and fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "./recipe";

import { bell, burst, buzz, chime, clang, crackle, cry, growl, rush, thump } from "./recipe";

/** The recipes of the common foes, each given the number of its variant to shift by. */
export const foes = {
	"wolf-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.14, decay: 0.24, gain: 0.8, from: -4, time: 0.2 }),
				pitch: 43 + v,
			},
		],
		loudness: -13.5,
	}),
	"wolf-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.01,
					decay: 0.14,
					gain: 0.9,
					from: 9,
					time: 0.05,
					cutoff: 700,
				}),
				pitch: 50 + v,
			},
			burst(0.14, 0.04, 0.9, 2600),
		],
		loudness: -11.5,
	}),
	"goblin-signal": (v: number): Recipe => ({
		blips: [0, 0.13, 0.24].map((at, index) => ({
			instrument: cry({ attack: 0.006, decay: 0.08, gain: 0.6, from: -5, time: 0.04 }),
			pitch: 69 + v + index * 3,
			at,
		})),
		loudness: -13.5,
	}),
	"goblin-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.008, decay: 0.18, gain: 0.7, from: 8, time: 0.09 }),
				pitch: 66 + v,
			},
			rush(0.03, { attack: 0.02, decay: 0.09, gain: 0.6, cutoff: 1500, opens: 2200 }),
		],
		loudness: -11.5,
	}),
	"spider-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 9, 0.5, 0.6, 3000 + v * 200, v),
			rush(0.1, { attack: 0.18, decay: 0.08, gain: 0.35, cutoff: 5000, resonance: 0.3 }),
		],
		loudness: -14.5,
	}),
	"spider-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.14, gain: 0.9, cutoff: 3600 + v * 200, opens: 2400 }),
			burst(0.12, 0.05, 0.9, 1700),
			burst(0.18, 0.05, 0.6, 1500),
		],
		loudness: -12,
	}),
	"treant-signal": (v: number): Recipe => ({
		blips: [0, 0.14, 0.26, 0.36, 0.45, 0.53].map((at, index) =>
			rush(at, {
				attack: 0.02,
				decay: 0.09,
				gain: 0.6 + index * 0.08,
				cutoff: 260 + index * 45 + v * 20,
				resonance: 0.85,
			}),
		),
		loudness: -13.5,
	}),
	"treant-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.07, decay: 0.12, gain: 0.7, cutoff: 420, opens: 900 }),
			{ instrument: thump(0.3, 1, 12), pitch: 33 + v, at: 0.2 },
			...crackle(0.2, 7, 0.4, 0.6, 1100, v),
		],
		loudness: -10,
	}),
	"wasp-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.2, decay: 0.08, gain: 0.6, from: -6, time: 0.16 }),
				pitch: 62 + v,
			},
		],
		loudness: -14.5,
	}),
	"wasp-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.01, decay: 0.2, gain: 0.7, from: 12, time: 0.1 }),
				pitch: 59 + v,
			},
			burst(0.22, 0.025, 0.7, 4200),
		],
		loudness: -12,
	}),
	"eel-signal": (v: number): Recipe => ({
		blips: [0, 0.1, 0.18, 0.25, 0.31].map((at, index) => ({
			instrument: buzz({
				attack: 0.003,
				decay: 0.05,
				gain: 0.4 + index * 0.08,
				cutoff: 1200 + index * 250,
			}),
			pitch: 45 + v + index * 2,
			at,
		})),
		loudness: -13.5,
	}),
	"eel-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.002, decay: 0.28, gain: 0.8, from: 15, time: 0.06 }),
				pitch: 45 + v,
			},
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.6, cutoff: 800, opens: 1500 }),
		],
		loudness: -11.5,
	}),
	"crab-signal": (v: number): Recipe => ({
		blips: [0, 0.16, 0.42, 0.58].flatMap((at) => [
			burst(at, 0.03, 0.8, 2400),
			{ instrument: thump(0.04, 0.5, 6), pitch: 62 + v, at },
		]),
		loudness: -14,
	}),
	"crab-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.05, gain: 0.5, cutoff: 1200, opens: 1400 }),
			{ instrument: clang(0.07, 0.5), pitch: 60 + v, at: 0.12 },
			burst(0.12, 0.07, 1, 1800),
			{ instrument: thump(0.14, 0.8, 10), pitch: 42 + v, at: 0.12 },
		],
		loudness: -11,
	}),
	"siren-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.18,
					decay: 0.4,
					gain: 0.5,
					from: -7,
					time: 0.16,
					cutoff: 1000,
				}),
				pitch: 76 + v,
			},
			{
				instrument: cry({ attack: 0.2, decay: 0.4, gain: 0.35, from: -7, time: 0.2, cutoff: 1000 }),
				pitch: 83 + v,
				at: 0.1,
			},
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.45 }],
		loudness: -13.5,
	}),
	"siren-attack": (v: number): Recipe => ({
		blips: [0, 1].map((shift) => ({
			instrument: cry({ attack: 0.02, decay: 0.4, gain: 0.5, from: 7, time: 0.22, cutoff: 2200 }),
			pitch: 81 + v + shift,
		})),
		effects: [{ type: "reverb", size: 0.7, mix: 0.35 }],
		loudness: -12,
	}),
	"golem-signal": (v: number): Recipe => ({
		blips: [
			burst(0, 0.4, 0.8, 240 + v * 20, 260),
			...crackle(0.05, 6, 0.6, 0.6, 700, v),
			{
				instrument: growl({
					attack: 0.3,
					decay: 0.2,
					gain: 0.4,
					from: -5,
					time: 0.25,
					cutoff: 220,
				}),
				pitch: 33 + v,
			},
		],
		loudness: -12.5,
	}),
	"golem-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.42, 1, 16), pitch: 29 + v },
			burst(0, 0.26, 1, 460, 1500),
			...crackle(0.12, 6, 0.6, 0.45, 900, v),
		],
		loudness: -9.5,
	}),
	"salamander-signal": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.34,
				decay: 0.08,
				gain: 0.8,
				cutoff: 1400 + v * 120,
				opens: 1800,
				resonance: 0.3,
			}),
			...crackle(0.2, 5, 0.5, 0.35, 2600, v),
		],
		loudness: -14,
	}),
	"salamander-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.42, gain: 1, cutoff: 460 + v * 50, opens: 2100 }),
			{
				instrument: growl({ attack: 0.02, decay: 0.2, gain: 0.4, from: 6, time: 0.1 }),
				pitch: 40 + v,
			},
			...crackle(0.1, 7, 0.7, 0.35, 2200, v),
		],
		loudness: -11,
	}),
	"imp-signal": (v: number): Recipe => ({
		blips: [0, 0.09, 0.18, 0.27, 0.36].map((at, index) => ({
			instrument: cry({ attack: 0.004, decay: 0.05, gain: 0.55, from: 4, time: 0.03 }),
			pitch: 81 + v + [0, 3, 0, 3, 7][index]!,
			at,
		})),
		loudness: -14.5,
	}),
	"imp-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.005, decay: 0.16, gain: 0.5, from: 14, time: 0.08 }),
				pitch: 71 + v,
			},
			rush(0.04, { attack: 0.03, decay: 0.16, gain: 0.7, cutoff: 700, opens: 2200 }),
		],
		loudness: -12,
	}),
	"wisp-signal": (v: number): Recipe => ({
		blips: chime([91 + v, 90 + v, 94 + v, 97 + v], 0.12, 0.22, 0.4),
		effects: [{ type: "reverb", size: 0.8, mix: 0.45 }],
		loudness: -15,
	}),
	"wisp-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: { ...bell(0.32, 0.6), sweep: { from: 17, time: 0.1 } }, pitch: 78 + v },
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.4, cutoff: 3800, opens: 1200, resonance: 0.6 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -12.5,
	}),
	"wight-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.3, decay: 0.3, gain: 0.7, cutoff: 620 + v * 40, resonance: 0.8 }),
			{
				instrument: growl({
					attack: 0.25,
					decay: 0.35,
					gain: 0.35,
					cutoff: 260,
					from: -2,
					time: 0.3,
				}),
				pitch: 45 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -13.5,
	}),
	"wight-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.16, gain: 0.8, cutoff: 1100 + v * 100, opens: 2200 }),
			{
				instrument: growl({ attack: 0.02, decay: 0.3, gain: 0.5, from: 5, time: 0.12 }),
				pitch: 47 + v,
			},
			{ instrument: clang(0.12, 0.2), pitch: 70 + v, at: 0.16 },
		],
		loudness: -11,
	}),
	"bell-signal": (v: number): Recipe => ({
		blips: [
			...[0, 0.16, 0.32].map((at) => ({ instrument: bell(0.16, 0.35), pitch: 57 + v, at })),
			{ instrument: bell(0.5, 0.5), pitch: 45 + v, at: 0.46 },
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -13.5,
	}),
	"bell-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(1.1, 0.8), pitch: 45 + v },
			{ instrument: bell(0.8, 0.4), pitch: 52 + v },
			{ instrument: clang(0.2, 0.25), pitch: 57 + v },
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.3 }],
		loudness: -11,
	}),
	"geode-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 12, 0.55, 0.7, 900 + v * 60, v),
			rush(0.05, { attack: 0.35, decay: 0.12, gain: 0.6, cutoff: 260, opens: 300 }),
			...chime([79 + v, 86 + v], 0.2, 0.18, 0.2),
		],
		loudness: -13,
	}),
	"geode-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.32, 1, 14), pitch: 31 + v },
			burst(0, 0.22, 0.8, 500, 900),
			...crackle(0.06, 8, 0.4, 0.5, 2400, v),
			...chime([91 + v, 86 + v, 82 + v], 0.05, 0.2, 0.18),
		],
		loudness: -10.5,
	}),
	"prism-signal": (v: number): Recipe => ({
		blips: chime([74 + v, 78 + v, 81 + v, 85 + v, 90 + v], 0.09, 0.24, 0.35),
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -14,
	}),
	"prism-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: { ...bell(0.22, 0.6), sweep: { from: 14, time: 0.08 } }, pitch: 85 + v },
			{ instrument: { ...bell(0.2, 0.4), sweep: { from: 10, time: 0.08 } }, pitch: 78 + v },
			rush(0, { attack: 0.01, decay: 0.12, gain: 0.4, cutoff: 5200, opens: 1500 }),
		],
		loudness: -12.5,
	}),
	"dial-signal": (v: number): Recipe => ({
		blips: [
			...[0, 0.2, 0.4, 0.6].map((at, index) => ({
				instrument: clang(0.05, 0.35 + index * 0.08),
				pitch: (index % 2 === 0 ? 76 : 71) + v,
				at,
			})),
			burst(0, 0.5, 0.4, 200),
		],
		loudness: -13.5,
	}),
	"dial-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 8), pitch: 34 + v },
			{ instrument: bell(0.7, 0.5), pitch: 50 + v },
			burst(0.02, 0.25, 0.6, 700),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.25 }],
		loudness: -11,
	}),
	"marble-signal": (v: number): Recipe => ({
		blips: [
			burst(0, 0.03, 0.7, 2600),
			burst(0.16, 0.03, 0.8, 3000),
			{ instrument: bell(0.4, 0.35), pitch: 69 + v, at: 0.16 },
			{ instrument: bell(0.4, 0.25), pitch: 76 + v, at: 0.16 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -14,
	}),
	"marble-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.04, decay: 0.16, gain: 0.9, cutoff: 2400 + v * 150, opens: 3000 }),
			{ instrument: clang(0.18, 0.25), pitch: 81 + v, at: 0.08 },
			burst(0.12, 0.05, 0.7, 1800),
		],
		loudness: -11.5,
	}),
	"crook-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.06,
					decay: 0.22,
					gain: 0.5,
					from: -7,
					time: 0.12,
					cutoff: 2200,
				}),
				pitch: 81 + v,
			},
			{
				instrument: cry({
					attack: 0.03,
					decay: 0.24,
					gain: 0.5,
					from: 5,
					time: 0.12,
					cutoff: 2200,
				}),
				pitch: 86 + v,
				at: 0.26,
			},
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -14,
	}),
	"crook-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.3, gain: 0.7, cutoff: 900 + v * 80, resonance: 0.75 }),
			{ instrument: { ...bell(0.3, 0.45), sweep: { from: -9, time: 0.1 } }, pitch: 73 + v },
			{ instrument: thump(0.16, 0.7, 9), pitch: 43 + v, at: 0.05 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -12,
	}),
};

/** The recipes of the bosses, each given the number of its variant to shift by. */
export const bosses = {
	"minotaur-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.16,
					decay: 0.95,
					gain: 1,
					from: -7,
					time: 0.16,
					cutoff: 480,
				}),
				pitch: 38 + v,
			},
			{
				instrument: growl({ attack: 0.2, decay: 0.8, gain: 0.6, from: -5, time: 0.2, cutoff: 700 }),
				pitch: 45 + v,
			},
			rush(0, { attack: 0.2, decay: 0.7, gain: 0.4, cutoff: 700, opens: 700 }),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -10,
	}),
	"minotaur-phase": (v: number): Recipe => ({
		blips: [
			burst(0, 0.12, 0.8, 900),
			{ instrument: thump(0.3, 0.8, 9), pitch: 31 + v },
			{ instrument: thump(0.3, 0.8, 9), pitch: 31 + v, at: 0.5 },
			{
				instrument: growl({ attack: 0.2, decay: 0.8, gain: 1, from: -12, time: 0.35, cutoff: 620 }),
				pitch: 43 + v,
				at: 0.8,
			},
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -10,
	}),
	"minotaur-tired": (v: number): Recipe => ({
		blips: [0, 0.8].flatMap((at) => [
			rush(at, { attack: 0.12, decay: 0.24, gain: 0.8, cutoff: 520 + v * 40, opens: 500 }),
			{
				instrument: growl({ attack: 0.1, decay: 0.24, gain: 0.3, from: 4, time: 0.2, cutoff: 240 }),
				pitch: 36 + v,
				at,
			},
		]),
		loudness: -14.5,
	}),
	"minotaur-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.05, decay: 1.1, gain: 0.9, from: 12, time: 0.6 }),
				pitch: 30 + v,
			},
			{ instrument: thump(0.6, 1, 14), pitch: 28 + v, at: 1.7 },
			burst(1.7, 0.4, 0.9, 500, 900),
			{ instrument: clang(0.4, 0.3), pitch: 57 + v, at: 1.95 },
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.3 }],
		loudness: -10,
	}),
	"arachne-roar": (v: number): Recipe => ({
		blips: [
			...[0, 1, 6].map((shift) => ({
				instrument: cry({ attack: 0.08, decay: 0.8, gain: 0.5, from: 9, time: 0.35, cutoff: 2600 }),
				pitch: 74 + v + shift,
			})),
			...crackle(0, 16, 1.7, 0.4, 3400, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -11,
	}),
	"arachne-phase": (v: number): Recipe => ({
		blips: [
			...crackle(0, 20, 1.4, 0.6, 2600, v),
			...[0, 1].map((shift) => ({
				instrument: cry({ attack: 0.4, decay: 0.5, gain: 0.5, from: -14, time: 0.4, cutoff: 2400 }),
				pitch: 79 + v + shift,
				at: 0.6,
			})),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -11,
	}),
	"arachne-tired": (v: number): Recipe => ({
		blips: [
			...crackle(0, 6, 1.2, 0.5, 1900, v),
			{
				instrument: cry({ attack: 0.12, decay: 0.5, gain: 0.45, from: 5, time: 0.4, cutoff: 900 }),
				pitch: 64 + v,
			},
		],
		loudness: -14.5,
	}),
	"arachne-fall": (v: number): Recipe => ({
		blips: [
			...[0, 1].map((shift) => ({
				instrument: cry({ attack: 0.02, decay: 1.2, gain: 0.5, from: 24, time: 0.6, cutoff: 2200 }),
				pitch: 58 + v + shift,
			})),
			...crackle(0.8, 14, 1.3, 0.6, 1600, v),
			{ instrument: thump(0.3, 0.8, 9), pitch: 38 + v, at: 2 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -10.5,
	}),
	"hydra-roar": (v: number): Recipe => ({
		blips: [0, 0.18, 0.34].flatMap((at, index) => [
			{
				instrument: growl({
					attack: 0.1,
					decay: 0.8,
					gain: 0.7,
					from: -5,
					time: 0.14,
					cutoff: 560,
				}),
				pitch: 41 + v + [0, 6, 11][index]!,
				at,
			},
			rush(at, { attack: 0.12, decay: 0.7, gain: 0.3, cutoff: 3800, resonance: 0.2 }),
		]),
		effects: [{ type: "reverb", size: 0.8, mix: 0.3 }],
		loudness: -10,
	}),
	"hydra-phase": (v: number): Recipe => ({
		blips: [
			burst(0, 0.5, 0.9, 700, 1500),
			...[0.5, 0.62, 0.74, 0.86].map((at, index) => ({
				instrument: growl({
					attack: 0.08,
					decay: 0.7,
					gain: 0.6,
					from: -9,
					time: 0.2,
					cutoff: 600,
				}),
				pitch: 41 + v + index * 5,
				at,
			})),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.3 }],
		loudness: -10,
	}),
	"hydra-tired": (v: number): Recipe => ({
		blips: [0, 0.35, 0.8].map((at, index) =>
			rush(at, {
				attack: 0.14,
				decay: 0.3,
				gain: 0.8,
				cutoff: 2600 - index * 500 + v * 100,
				resonance: 0.2,
			}),
		),
		loudness: -15.5,
	}),
	"hydra-fall": (v: number): Recipe => ({
		blips: [
			...[0, 0.35, 0.7].map((at, index) => ({
				instrument: growl({
					attack: 0.04,
					decay: 0.7,
					gain: 0.8,
					from: 14,
					time: 0.4,
					cutoff: 500,
				}),
				pitch: 41 + v - index * 5,
				at,
			})),
			burst(2, 0.9, 1, 600, 2200),
			{ instrument: thump(0.5, 0.9, 12), pitch: 29 + v, at: 2 },
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
		loudness: -10,
	}),
	"talos-roar": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(1, 0.6), pitch: 45 + v },
			{ instrument: clang(0.9, 0.5), pitch: 52 + v, at: 0.08 },
			{
				instrument: buzz({ attack: 0.3, decay: 0.8, gain: 0.6, from: -12, time: 0.3, cutoff: 700 }),
				pitch: 33 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -10,
	}),
	"talos-phase": (v: number): Recipe => ({
		blips: [
			...[0, 0.3, 0.55, 0.75, 0.9].map((at, index) => ({
				instrument: clang(0.2, 0.4 + index * 0.06),
				pitch: 50 + v + index * 3,
				at,
			})),
			rush(0.6, { attack: 0.4, decay: 0.5, gain: 0.7, cutoff: 1800, opens: 2600, resonance: 0.3 }),
			{ instrument: thump(0.4, 0.9, 14), pitch: 31 + v, at: 1.05 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -10,
	}),
	"talos-tired": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.7, gain: 0.7, cutoff: 3000 + v * 200, resonance: 0.3 }),
			{
				instrument: buzz({ attack: 0.02, decay: 0.7, gain: 0.4, from: 14, time: 0.4, cutoff: 500 }),
				pitch: 31 + v,
			},
			{ instrument: clang(0.2, 0.2), pitch: 55 + v, at: 1 },
		],
		loudness: -14.5,
	}),
	"talos-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.02, decay: 1.2, gain: 0.6, from: 20, time: 0.6, cutoff: 700 }),
				pitch: 28 + v,
			},
			...[1.2, 1.55, 1.8, 2, 2.3].flatMap((at, index) => [
				{ instrument: clang(0.35, 0.5 - index * 0.06), pitch: 57 + v - ((index * 5) % 9), at },
				burst(at, 0.14, 0.5, 900),
			]),
			{ instrument: thump(0.7, 1, 15), pitch: 27 + v, at: 2 },
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -10,
	}),
	"fenrir-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.1,
					decay: 0.5,
					gain: 0.8,
					from: -6,
					time: 0.12,
					cutoff: 560,
				}),
				pitch: 41 + v,
			},
			{
				instrument: cry({
					attack: 0.3,
					decay: 1.1,
					gain: 0.7,
					from: -14,
					time: 0.24,
					cutoff: 1100,
				}),
				pitch: 69 + v,
				at: 0.5,
			},
			{
				instrument: cry({
					attack: 0.35,
					decay: 1,
					gain: 0.35,
					from: -14,
					time: 0.28,
					cutoff: 1100,
				}),
				pitch: 76 + v,
				at: 0.6,
			},
		],
		effects: [{ type: "reverb", size: 1, mix: 0.45 }],
		loudness: -10.5,
	}),
	"fenrir-phase": (v: number): Recipe => ({
		blips: [
			...[0, 0.32, 0.6].map((at, index) => ({
				instrument: growl({
					attack: 0.02,
					decay: 0.2,
					gain: 0.8,
					from: 8,
					time: 0.05,
					cutoff: 700,
				}),
				pitch: 45 + v + index * 2,
				at,
			})),
			{
				instrument: growl({ attack: 0.3, decay: 0.7, gain: 1, from: -9, time: 0.3, cutoff: 760 }),
				pitch: 45 + v,
				at: 0.9,
			},
			...crackle(0.9, 8, 1, 0.3, 5000, v),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.3 }],
		loudness: -10,
	}),
	"fenrir-tired": (v: number): Recipe => ({
		blips: [0, 0.3, 0.6, 0.9].map((at) =>
			rush(at, {
				attack: 0.05,
				decay: 0.1,
				gain: 0.8,
				cutoff: 900 + v * 60,
				opens: 700,
				resonance: 0.3,
			}),
		),
		loudness: -15,
	}),
	"fenrir-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.06, decay: 1.3, gain: 0.7, from: 17, time: 0.7, cutoff: 900 }),
				pitch: 52 + v,
			},
			{ instrument: thump(0.5, 1, 12), pitch: 30 + v, at: 2.2 },
			burst(2.2, 0.4, 0.8, 600, 900),
			...crackle(2.3, 7, 1, 0.35, 4600, v),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10.5,
	}),
	"fafnir-roar": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.5, decay: 0.2, gain: 0.5, cutoff: 400, opens: 900, resonance: 0.2 }),
			{
				instrument: growl({ attack: 0.12, decay: 1.5, gain: 1, from: 7, time: 0.4, cutoff: 700 }),
				pitch: 31 + v,
				at: 0.6,
			},
			{
				instrument: cry({ attack: 0.2, decay: 1.1, gain: 0.5, from: -9, time: 0.3, cutoff: 900 }),
				pitch: 55 + v,
				at: 0.7,
			},
			{ instrument: thump(0.5, 1, 12), pitch: 26 + v, at: 0.6 },
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10,
	}),
	"fafnir-phase": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.05, decay: 1.2, gain: 1, from: -7, time: 0.3, cutoff: 820 }),
				pitch: 34 + v,
			},
			{
				instrument: growl({ attack: 0.3, decay: 0.9, gain: 0.7, from: 5, time: 0.2, cutoff: 1000 }),
				pitch: 41 + v,
				at: 0.5,
			},
			...crackle(0.2, 12, 1.2, 0.35, 4200, v),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
		loudness: -10,
	}),
	"fafnir-tired": (v: number): Recipe => ({
		blips: [0, 0.5, 1].map((at) =>
			rush(at, {
				attack: 0.14,
				decay: 0.2,
				gain: 0.8,
				cutoff: 500 + v * 40,
				opens: 500,
				resonance: 0.25,
			}),
		),
		loudness: -15,
	}),
	"fafnir-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.08, decay: 1.6, gain: 1, from: 12, time: 0.9, cutoff: 700 }),
				pitch: 29 + v,
			},
			{ instrument: thump(0.7, 1, 14), pitch: 25 + v, at: 1.8 },
			burst(1.8, 0.5, 0.9, 500, 900),
			...crackle(1.95, 14, 1.4, 0.4, 6200, v),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10.5,
	}),
	"typhon-roar": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 1.7, gain: 1, from: -8, time: 0.6, cutoff: 560 }),
				pitch: 27 + v,
			},
			{ instrument: thump(0.6, 1, 14), pitch: 24 + v, at: 0.35 },
			{ instrument: thump(0.6, 1, 14), pitch: 23 + v, at: 0.8 },
			burst(0.8, 0.5, 0.9, 420, 700),
			...crackle(0.9, 14, 1.2, 0.4, 3200, v),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10,
	}),
	"typhon-phase": (v: number): Recipe => ({
		blips: [
			burst(0, 0.9, 1, 300, 1400),
			{
				instrument: growl({ attack: 0.1, decay: 1.4, gain: 1, from: 9, time: 0.5, cutoff: 760 }),
				pitch: 30 + v,
				at: 0.15,
			},
			{ instrument: thump(0.8, 1, 16), pitch: 22 + v, at: 0.1 },
			...crackle(0.2, 22, 1.5, 0.45, 5200, v),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.35 }],
		loudness: -10,
	}),
	"typhon-tired": (v: number): Recipe => ({
		blips: [0, 0.6, 1.2].map((at) =>
			rush(at, {
				attack: 0.2,
				decay: 0.24,
				gain: 0.9,
				cutoff: 340 + v * 30,
				opens: 360,
				resonance: 0.25,
			}),
		),
		loudness: -15,
	}),
	"typhon-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.1, decay: 1.8, gain: 1, from: 10, time: 1, cutoff: 520 }),
				pitch: 25 + v,
			},
			{ instrument: thump(0.9, 1, 16), pitch: 21 + v, at: 1.5 },
			burst(1.5, 0.8, 1, 360, 800),
			...crackle(1.7, 18, 1.6, 0.45, 3000, v),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10.5,
	}),
	"leviathan-roar": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.7, decay: 0.5, gain: 0.8, cutoff: 300, opens: 1500, resonance: 0.15 }),
			{
				instrument: cry({ attack: 0.35, decay: 1.5, gain: 0.8, from: -14, time: 0.9, cutoff: 760 }),
				pitch: 43 + v,
				at: 0.5,
			},
			{
				instrument: cry({ attack: 0.4, decay: 1.2, gain: 0.4, from: 9, time: 0.8, cutoff: 1000 }),
				pitch: 55 + v,
				at: 1,
			},
		],
		effects: [{ type: "reverb", size: 1, mix: 0.5 }],
		loudness: -10,
	}),
	"leviathan-phase": (v: number): Recipe => ({
		blips: [
			...[0, 0.4, 0.8].map((at) =>
				rush(at, {
					attack: 0.25,
					decay: 0.3,
					gain: 0.8,
					cutoff: 500 + at * 400,
					opens: 900,
					resonance: 0.3,
				}),
			),
			{
				instrument: cry({ attack: 0.1, decay: 1.4, gain: 0.9, from: 16, time: 0.5, cutoff: 900 }),
				pitch: 40 + v,
				at: 0.3,
			},
		],
		effects: [{ type: "reverb", size: 1, mix: 0.45 }],
		loudness: -10,
	}),
	"leviathan-tired": (v: number): Recipe => ({
		blips: [0, 0.55, 1.1].map((at) =>
			rush(at, {
				attack: 0.12,
				decay: 0.26,
				gain: 0.8,
				cutoff: 1100 + v * 50,
				opens: -500,
				resonance: 0.35,
			}),
		),
		loudness: -15,
	}),
	"leviathan-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.1, decay: 1.9, gain: 0.8, from: 19, time: 1.2, cutoff: 800 }),
				pitch: 38 + v,
			},
			rush(1.4, { attack: 0.08, decay: 1, gain: 1, cutoff: 1800, opens: -1300, resonance: 0.15 }),
			{ instrument: thump(0.6, 0.9, 12), pitch: 27 + v, at: 1.45 },
		],
		effects: [{ type: "reverb", size: 1, mix: 0.5 }],
		loudness: -10.5,
	}),
	"lindorm-roar": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.3, decay: 0.9, gain: 0.7, cutoff: 5200, opens: 1200, resonance: 0.4 }),
			{
				instrument: cry({ attack: 0.05, decay: 1, gain: 0.8, from: -6, time: 0.15, cutoff: 1700 }),
				pitch: 62 + v,
				at: 0.4,
			},
			{
				instrument: growl({ attack: 0.1, decay: 1, gain: 0.7, from: 5, time: 0.3, cutoff: 1100 }),
				pitch: 43 + v,
				at: 0.45,
			},
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -10.5,
	}),
	"lindorm-phase": (v: number): Recipe => ({
		blips: [
			...chime([83 + v, 78 + v, 74 + v, 69 + v], 0.09, 0.7, 0.35),
			rush(0.2, { attack: 0.2, decay: 0.9, gain: 0.8, cutoff: 6000, opens: -3000, resonance: 0.4 }),
			{
				instrument: cry({ attack: 0.04, decay: 0.9, gain: 0.7, from: 8, time: 0.2, cutoff: 1900 }),
				pitch: 60 + v,
				at: 0.45,
			},
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -10.5,
	}),
	"lindorm-tired": (v: number): Recipe => ({
		blips: [0, 0.4, 0.8].map((at) =>
			rush(at, {
				attack: 0.08,
				decay: 0.2,
				gain: 0.7,
				cutoff: 3600 + v * 100,
				opens: 800,
				resonance: 0.35,
			}),
		),
		loudness: -16,
	}),
	"lindorm-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.05, decay: 1.5, gain: 0.8, from: 14, time: 0.8, cutoff: 1500 }),
				pitch: 56 + v,
			},
			rush(0.4, { attack: 0.4, decay: 1.1, gain: 0.6, cutoff: 5000, opens: -3600, resonance: 0.3 }),
			{ instrument: thump(0.5, 0.8, 10), pitch: 31 + v, at: 1.5 },
			...chime([74 + v, 69 + v, 62 + v], 0.14, 0.9, 0.3),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10.5,
	}),
	"nidhogg-roar": (v: number): Recipe => ({
		blips: [
			...crackle(0, 9, 0.6, 0.5, 1400, v),
			{
				instrument: growl({ attack: 0.05, decay: 1.3, gain: 1, from: -4, time: 0.12, cutoff: 900 }),
				pitch: 35 + v,
				at: 0.5,
			},
			{
				instrument: growl({
					attack: 0.05,
					decay: 1.1,
					gain: 0.7,
					from: -5,
					time: 0.2,
					cutoff: 700,
				}),
				pitch: 34.4 + v,
				at: 0.55,
			},
			burst(0.5, 0.3, 0.7, 900, 300),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
		loudness: -10,
	}),
	"nidhogg-phase": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.8, decay: 0.3, gain: 0.8, cutoff: 1800, opens: -1500, resonance: 0.3 }),
			{
				instrument: growl({ attack: 0.4, decay: 1.2, gain: 1, from: 12, time: 0.8, cutoff: 480 }),
				pitch: 28 + v,
				at: 0.3,
			},
			{ instrument: thump(0.7, 0.9, 10), pitch: 24 + v, at: 0.9 },
		],
		effects: [{ type: "reverb", size: 1, mix: 0.5 }],
		loudness: -10,
	}),
	"nidhogg-tired": (v: number): Recipe => ({
		blips: [0, 0.35, 0.8, 1.15].map((at, index) =>
			rush(at, {
				attack: 0.07,
				decay: 0.18,
				gain: index % 2 === 0 ? 0.9 : 0.6,
				cutoff: 620 + v * 40,
				opens: 300,
				resonance: 0.45,
			}),
		),
		loudness: -15,
	}),
	"nidhogg-fall": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.05, decay: 1.5, gain: 1, from: 14, time: 1.1, cutoff: 640 }),
				pitch: 30 + v,
			},
			{ instrument: thump(0.6, 1, 13), pitch: 25 + v, at: 1.6 },
			...crackle(0.7, 16, 1.5, 0.5, 1500, v),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10.5,
	}),
	"ladon-roar": (v: number): Recipe => ({
		blips: [0, 0.16, 0.32, 0.46, 0.6].map((at, index) => ({
			instrument: growl({
				attack: 0.05,
				decay: 1 - at * 0.5,
				gain: 0.65,
				from: index % 2 === 0 ? 6 : -6,
				time: 0.2,
				cutoff: 800 + index * 130,
			}),
			pitch: 35 + v + [0, 5, 10, 3, 14][index]!,
			at,
		})),
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10,
	}),
	"ladon-phase": (v: number): Recipe => ({
		blips: [
			...[0, 0.12, 0.24].map((at, index) => ({
				instrument: cry({
					attack: 0.05,
					decay: 0.9,
					gain: 0.6,
					from: -7,
					time: 0.25,
					cutoff: 1300,
				}),
				pitch: 48 + v + index * 4,
				at,
			})),
			rush(0.3, { attack: 0.5, decay: 0.6, gain: 0.6, cutoff: 1500, opens: 2200, resonance: 0.2 }),
			...chime([72 + v, 76 + v, 79 + v], 0.12, 0.6, 0.25),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
		loudness: -10.5,
	}),
	"ladon-tired": (v: number): Recipe => ({
		blips: [0, 0.14, 0.6, 0.76, 1.2].map((at, index) =>
			rush(at, {
				attack: 0.09,
				decay: 0.18,
				gain: 0.65,
				cutoff: 700 + index * 130 + v * 40,
				opens: 420,
				resonance: 0.3,
			}),
		),
		loudness: -15,
	}),
	"ladon-fall": (v: number): Recipe => ({
		blips: [
			...[0, 0.3, 0.6, 0.9, 1.2].map((at, index) => ({
				instrument: growl({
					attack: 0.05,
					decay: 0.8,
					gain: 0.8,
					from: 9,
					time: 0.5,
					cutoff: 900 - index * 90,
				}),
				pitch: 42 + v - index * 3,
				at,
			})),
			{ instrument: thump(0.7, 1, 13), pitch: 25 + v, at: 1.8 },
			burst(1.8, 0.4, 0.8, 600, 800),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10.5,
	}),
};
