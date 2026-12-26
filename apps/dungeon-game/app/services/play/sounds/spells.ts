/**
 * The spells, each when it leaves the hand, on its way and where it lands. Fire is breath, ice is
 * glass, lightning is a wire about to break, wind is air alone, earth is weight, light is a bell and
 * darkness is a voice that falls; the rank only makes them larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "./recipe";

import { burst, buzz, chime, clang, crackle, cry, growl, rush, thump } from "./recipe";

/** The same notes, later. */
function after(at: number, blips: Blip[]): Blip[] {
	return blips.map((blip) => ({ ...blip, at: (blip.at ?? 0) + at }));
}

/** A strike of lightning: a snap, then a wire that shakes. */
function zap(at: number, pitch: number, decay: number, gain: number): Blip[] {
	return [
		burst(at, 0.03, gain, 5000, 3000),
		{ instrument: buzz({ attack: 0.001, decay, gain, from: 19, time: 0.03 }), pitch, at },
	];
}

/** Bones that knock against each other, a few times. */
function rattle(at: number, count: number, shift: number): Blip[] {
	return Array.from({ length: count }, (_, index) => ({
		instrument: clang(0.05, 0.3 - index * 0.02),
		pitch: 70 + shift + ((index * 7) % 9),
		at: at + index * 0.09 + (index % 3) * 0.03,
	}));
}

/** The recipes of the spells, each given the number of its variant to shift by. */
export const spells = {
	"fireball-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.2, gain: 0.9, cutoff: 500 + v * 60, opens: 1900 }),
			{ instrument: thump(0.16, 0.4, 7), pitch: 45 + v },
			...crackle(0.1, 4, 0.4, 0.25, 2400, v),
		],
		loudness: -12,
	}),
	"fireball-flight": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.12,
				decay: 0.4,
				gain: 0.7,
				cutoff: 380 + v * 40,
				opens: 500,
				resonance: 0.3,
			}),
			...crackle(0, 6, 0.9, 0.2, 1800, v),
		],
		loudness: -19,
	}),
	"fireball-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.24, 0.9, 15), pitch: 38 + v },
			burst(0, 0.26, 0.9, 500, 3200),
			...crackle(0.2, 5, 0.5, 0.3, 2200, v),
		],
		loudness: -10,
	}),
	"wall-of-flames-cast": (v: number): Recipe => ({
		blips: [
			...[0, 0.16, 0.32, 0.48].map((at, index) =>
				rush(at, {
					attack: 0.05,
					decay: 0.26,
					gain: 0.6 + index * 0.1,
					cutoff: 420 + index * 90 + v * 40,
					opens: 1700,
				}),
			),
			{
				instrument: growl({ attack: 0.2, decay: 0.4, gain: 0.25, from: -5, time: 0.25 }),
				pitch: 36 + v,
			},
		],
		loudness: -11,
	}),
	"wall-of-flames-flight": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.35,
				decay: 0.8,
				gain: 0.7,
				cutoff: 320 + v * 40,
				opens: 420,
				resonance: 0.3,
			}),
			...crackle(0, 12, 2, 0.24, 1700, v),
		],
		loudness: -19,
	}),
	"wall-of-flames-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.24, gain: 1, cutoff: 700 + v * 80, opens: 2600 }),
			...crackle(0, 9, 0.6, 0.4, 2600, v),
		],
		loudness: -11,
	}),
	"meteor-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.7, gain: 0.5, from: -12, time: 0.4 }),
				pitch: 38 + v,
			},
			rush(0, { attack: 0.35, decay: 0.45, gain: 0.7, cutoff: 400, opens: 2600 }),
			...after(0.5, chime([62 + v, 69 + v, 74 + v], 0.1, 0.5, 0.25)),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -10,
	}),
	"meteor-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.5, decay: 0.35, gain: 0.3, from: 14, time: 0.6 }),
				pitch: 55 + v,
			},
			rush(0, { attack: 0.6, decay: 0.3, gain: 0.9, cutoff: 300, opens: 1900 }),
		],
		loudness: -14,
	}),
	"meteor-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.8, 1, 24), pitch: 28 + v },
			burst(0, 0.7, 1, 380, 3000),
			burst(0.08, 0.3, 0.7, 900, 2400),
			...crackle(0.4, 10, 1.4, 0.3, 1500, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -7.5,
	}),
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
	"ray-of-light-cast": (v: number): Recipe => ({
		blips: [
			...chime([81 + v, 88 + v], 0.03, 0.2, 0.45),
			{
				instrument: cry({ attack: 0.002, decay: 0.16, gain: 0.3, from: 12, time: 0.08 }),
				pitch: 76 + v,
			},
		],
		loudness: -14,
	}),
	"ray-of-light-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: cry({ attack: 0.04, decay: 0.3, gain: 0.2, cutoff: 3600 }), pitch: 93 + v },
			{ instrument: cry({ attack: 0.04, decay: 0.3, gain: 0.12, cutoff: 3600 }), pitch: 100 + v },
		],
		loudness: -21,
	}),
	"ray-of-light-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.03, 0.5, 5200, 1800),
			...chime([88 + v, 95 + v, 100 + v], 0.03, 0.24, 0.35),
			{ instrument: thump(0.07, 0.35, 10), pitch: 54 + v },
		],
		loudness: -12,
	}),
	"sanctuary-cast": (v: number): Recipe => ({
		blips: [
			...chime(
				[64, 71, 76, 83].map((pitch) => pitch + v),
				0.1,
				0.8,
				0.3,
			),
			rush(0, { attack: 0.3, decay: 0.3, gain: 0.3, cutoff: 1800, opens: 2600 }),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -11.5,
	}),
	"sanctuary-flight": (v: number): Recipe => ({
		blips: [64, 71, 76].map((pitch, index) => ({
			instrument: cry({ attack: 0.6, decay: 1, gain: 0.22, cutoff: 1400 }),
			pitch: pitch + v,
			at: index * 0.25,
		})),
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -20,
	}),
	"sanctuary-impact": (v: number): Recipe => ({
		blips: chime([83 + v, 90 + v], 0.05, 0.3, 0.4),
		loudness: -14,
	}),
	"healing-cast": (v: number): Recipe => ({
		blips: [
			...chime(
				[60, 64, 67, 72, 76, 79, 84].map((pitch) => pitch + v),
				0.07,
				1,
				0.3,
			),
			rush(0, { attack: 0.05, decay: 0.7, gain: 0.5, cutoff: 1500, opens: 3400 }),
		],
		effects: [{ type: "reverb", size: 0.95, mix: 0.45 }],
		loudness: -9.5,
	}),
	"healing-flight": (v: number): Recipe => ({
		blips: chime([72 + v, 79 + v, 84 + v], 0.2, 0.6, 0.25),
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -19,
	}),
	"healing-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 0.8, 12), pitch: 41 + v },
			burst(0, 0.35, 0.6, 2400, 3200),
			...chime([76 + v, 83 + v, 88 + v], 0.05, 0.9, 0.35),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -9,
	}),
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
	"skeleton-warrior-cast": (v: number): Recipe => ({
		blips: [
			...rattle(0, 6, v),
			{ instrument: cry({ attack: 0.1, decay: 0.4, gain: 0.3, cutoff: 900 }), pitch: 57 + v },
			{ instrument: clang(0.3, 0.3), pitch: 57 + v, at: 0.4 },
			...after(0.45, chime([64 + v, 67 + v], 0.1, 0.4, 0.22)),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -12,
	}),
	"skeleton-warrior-flight": (v: number): Recipe => ({ blips: rattle(0, 3, v), loudness: -19 }),
	"skeleton-warrior-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.12, gain: 0.8, cutoff: 1800 + v * 120, opens: 2200 }),
			{ instrument: clang(0.1, 0.2), pitch: 80 + v, at: 0.06 },
		],
		loudness: -14,
	}),
	"skeleton-archer-cast": (v: number): Recipe => ({
		blips: [
			...rattle(0, 6, v + 4),
			{
				instrument: cry({ attack: 0.2, decay: 0.14, gain: 0.3, from: -7, time: 0.2 }),
				pitch: 57 + v,
			},
			{ instrument: thump(0.12, 0.6, 9), pitch: 55 + v, at: 0.45 },
			...after(0.5, chime([67 + v, 71 + v], 0.1, 0.4, 0.22)),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -12,
	}),
	"skeleton-archer-flight": (v: number): Recipe => ({
		blips: [
			...rattle(0, 2, v + 4),
			{
				instrument: cry({ attack: 0.3, decay: 0.12, gain: 0.35, from: -7, time: 0.3 }),
				pitch: 55 + v,
			},
		],
		loudness: -19,
	}),
	"skeleton-archer-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.1, 0.7, 10), pitch: 54 + v },
			{
				instrument: cry({ attack: 0.001, decay: 0.14, gain: 0.35, from: 3, time: 0.03 }),
				pitch: 64 + v,
			},
			rush(0.02, { attack: 0.01, decay: 0.1, gain: 0.4, cutoff: 3200 + v * 200, opens: 1400 }),
		],
		loudness: -15,
	}),
	"skeleton-mage-cast": (v: number): Recipe => ({
		blips: [
			...rattle(0, 8, v + 3),
			{ instrument: cry({ attack: 0.4, decay: 0.7, gain: 0.35, cutoff: 700 }), pitch: 50 + v },
			...after(0.6, chime([62 + v, 65 + v, 68 + v], 0.12, 0.7, 0.24)),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -10.5,
	}),
	"skeleton-mage-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: cry({ attack: 0.45, decay: 0.2, gain: 0.35, cutoff: 800 }), pitch: 56 + v },
			...rattle(0, 2, v + 5),
		],
		loudness: -18,
	}),
	"skeleton-mage-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.22, 0.7, 14), pitch: 40 + v },
			rush(0, { attack: 0.02, decay: 0.3, gain: 0.7, cutoff: 1400, opens: -900, resonance: 0.5 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -12.5,
	}),
	/** A chant that climbs until it is said; the longest one takes 1.6 seconds, and so does this. */
	chant: (v: number): Recipe => ({
		blips: [
			...[50, 53, 57, 60, 62, 65, 69].map((pitch, index) => ({
				instrument: cry({
					attack: 0.09,
					decay: 0.3,
					gain: 0.26 + index * 0.05,
					cutoff: 700 + index * 160,
				}),
				pitch: pitch + v,
				at: index * 0.4,
			})),
			rush(0, { attack: 1.45, decay: 0.15, gain: 0.3, cutoff: 500, opens: 3200, resonance: 0.6 }),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -13,
	}),
	"no-mana": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.5, cutoff: 900, opens: -500 }),
			{ instrument: cry({ attack: 0.004, decay: 0.12, gain: 0.4, cutoff: 700 }), pitch: 57 + v },
			{
				instrument: cry({ attack: 0.004, decay: 0.2, gain: 0.35, cutoff: 500, from: 3, time: 0.1 }),
				pitch: 51 + v,
				at: 0.2,
			},
		],
		loudness: -16,
	}),
};
