/**
 * Every weapon's swing, hit and finisher. Weight decides them: a dagger is thin air and a quick cut, a
 * hammer is slow air and ground that shakes, and each finisher is its own weapon with more behind it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "./recipe";

import { burst, chime, clang, cry, noise, rush, thump } from "./recipe";

/** The recipes of the weapons, each given the number of its variant to shift by. */
export const weapons = {
	"swing-dagger": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.012, decay: 0.06, gain: 0.8, cutoff: 2600 + v * 260, opens: 3000 }),
		],
		loudness: -15,
	}),
	"hit-dagger": (v: number): Recipe => ({
		blips: [
			burst(0, 0.05, 0.8, 1800, 4000),
			{ instrument: thump(0.07, 0.5, 14), pitch: 52 + v },
			{ instrument: clang(0.05, 0.16), pitch: 88 + v },
		],
		loudness: -12,
	}),
	"finish-dagger": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.07, gain: 0.7, cutoff: 3000 + v * 200, opens: 3500 }),
			{ instrument: clang(0.22, 0.4), pitch: 90 + v, at: 0.14 },
			burst(0.14, 0.08, 0.8, 2400, 4000),
			{ instrument: thump(0.14, 0.7, 20), pitch: 46 + v, at: 0.14 },
		],
		loudness: -9,
	}),
	"swing-short-sword": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.022, decay: 0.09, gain: 0.9, cutoff: 1700 + v * 200, opens: 2800 }),
		],
		loudness: -13,
	}),
	"hit-short-sword": (v: number): Recipe => ({
		blips: [
			burst(0, 0.07, 0.8, 1300, 3800),
			{ instrument: thump(0.12, 0.7, 16), pitch: 45 + v },
			{ instrument: clang(0.06, 0.14), pitch: 81 + v },
		],
		loudness: -11,
	}),
	"finish-short-sword": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.07, decay: 0.08, gain: 0.8, cutoff: 1500 + v * 180, opens: 4200 }),
			burst(0.26, 0.12, 0.9, 1500, 4000),
			{ instrument: thump(0.2, 0.9, 19), pitch: 41 + v, at: 0.26 },
			{ instrument: clang(0.18, 0.25), pitch: 78 + v, at: 0.26 },
		],
		loudness: -9,
	}),
	"finish-long-sword": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.06, decay: 0.24, gain: 0.9, cutoff: 900 + v * 120, opens: 3400 }),
			burst(0.16, 0.14, 0.8, 1100, 3600),
			{ instrument: thump(0.24, 0.9, 18), pitch: 38 + v, at: 0.16 },
			{ instrument: clang(0.26, 0.24), pitch: 74 + v, at: 0.16 },
		],
		loudness: -8.5,
	}),
	"swing-heavy-sword": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.12, decay: 0.24, gain: 1, cutoff: 480 + v * 60, opens: 1700 }),
			{ instrument: clang(0.1, 0.06), pitch: 62 + v, at: 0.06 },
		],
		loudness: -11.5,
	}),
	"hit-heavy-sword": (v: number): Recipe => ({
		blips: [
			burst(0, 0.16, 0.9, 700, 2800),
			{ instrument: thump(0.28, 1, 17), pitch: 35 + v },
			{ instrument: clang(0.16, 0.2), pitch: 66 + v },
		],
		loudness: -9.5,
	}),
	"finish-heavy-sword": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.1, decay: 0.1, gain: 0.8, cutoff: 420, opens: 1600 }),
			{ instrument: thump(0.5, 1, 20), pitch: 31 + v, at: 0.34 },
			burst(0.34, 0.34, 0.9, 520 + v * 50, 2600),
			...[0.62, 0.78, 0.98].map((at, index) => burst(at, 0.07, 0.3 - index * 0.07, 1300)),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -8,
	}),
	"swing-hammer": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.17,
				decay: 0.2,
				gain: 1,
				cutoff: 300 + v * 40,
				opens: 900,
				resonance: 0.5,
			}),
		],
		loudness: -12,
	}),
	"hit-hammer": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.34, 1, 13), pitch: 32 + v },
			burst(0, 0.12, 1, 480, 1500),
			{ instrument: clang(0.09, 0.22), pitch: 56 + v },
		],
		loudness: -9,
	}),
	"finish-hammer": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.55, 1, 22), pitch: 30 + v },
			burst(0, 0.26, 1, 420, 2200),
			{ instrument: clang(0.5, 0.4), pitch: 59 + v },
			...chime([90 + v, 93 + v, 90 + v, 93 + v], 0.22, 0.16, 0.12).map((blip) => ({
				...blip,
				at: blip.at! + 0.4,
			})),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -8,
	}),
	"swing-spear": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.045,
				decay: 0.06,
				gain: 0.9,
				cutoff: 1300 + v * 150,
				opens: 4200,
				resonance: 0.6,
			}),
		],
		loudness: -13,
	}),
	"hit-spear": (v: number): Recipe => ({
		blips: [
			burst(0, 0.045, 0.9, 2200, 3000),
			{ instrument: thump(0.14, 0.8, 24), pitch: 47 + v },
			{
				instrument: noise(0.004, 0.1, 0.3, {
					type: "bandpass",
					cutoff: 760 + v * 60,
					resonance: 0.6,
				}),
				pitch: 60,
				at: 0.05,
			},
		],
		loudness: -10.5,
	}),
	"finish-spear": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.09, decay: 0.16, gain: 0.8, cutoff: 1100 + v * 120, opens: 4800 }),
			...[0.2, 0.32, 0.44].flatMap((at, index) => [
				burst(at, 0.05, 0.8 - index * 0.12, 1900, 3000),
				{ instrument: thump(0.13, 0.8 - index * 0.12, 22), pitch: 46 + v - index * 2, at },
			]),
		],
		loudness: -9,
	}),
	"bow-draw": (v: number): Recipe => ({
		blips: [
			...[0, 0.13, 0.24, 0.34, 0.43].map((at, index) => ({
				instrument: noise(0.02, 0.05, 0.4, {
					type: "bandpass" as const,
					cutoff: 480 + index * 130 + v * 30,
					resonance: 0.8,
				}),
				pitch: 60,
				at,
			})),
			{
				instrument: cry({ attack: 0.2, decay: 0.12, gain: 0.12, from: -7, time: 0.16 }),
				pitch: 57 + v,
			},
		],
		loudness: -20,
	}),
	"bow-release": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.12, 0.6, 9), pitch: 55 + v },
			{
				instrument: cry({ attack: 0.001, decay: 0.16, gain: 0.4, from: 3, time: 0.03 }),
				pitch: 62 + v,
			},
			rush(0.03, { attack: 0.01, decay: 0.12, gain: 0.5, cutoff: 3400 + v * 200, opens: 1500 }),
		],
		loudness: -12,
	}),
	"bow-hit": (v: number): Recipe => ({
		blips: [
			burst(0, 0.03, 0.9, 2600, 3000),
			{ instrument: thump(0.09, 0.8, 15), pitch: 50 + v },
			...[0.05, 0.09, 0.13].map((at, index) => ({
				instrument: cry({ attack: 0.002, decay: 0.035, gain: 0.25 - index * 0.06 }),
				pitch: 58 + v,
				at,
			})),
		],
		loudness: -11,
	}),
	"finish-bow": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.8, 14), pitch: 48 + v },
			{
				instrument: cry({ attack: 0.001, decay: 0.26, gain: 0.4, from: 5, time: 0.04 }),
				pitch: 57 + v,
			},
			rush(0.02, {
				attack: 0.015,
				decay: 0.34,
				gain: 0.8,
				cutoff: 2600 + v * 200,
				opens: 3800,
				resonance: 0.7,
			}),
		],
		loudness: -10,
	}),
	"swing-cestus": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.014,
				decay: 0.05,
				gain: 0.9,
				cutoff: 900 + v * 130,
				opens: 1300,
				resonance: 0.2,
			}),
		],
		loudness: -15,
	}),
	"hit-cestus": (v: number): Recipe => ({
		blips: [{ instrument: thump(0.09, 1, 11), pitch: 43 + v * 2 }, burst(0, 0.045, 0.9, 900, 1600)],
		loudness: -11.5,
	}),
	"finish-cestus": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.05, gain: 0.6, cutoff: 700, opens: 2400 }),
			{ instrument: thump(0.3, 1, 21), pitch: 37 + v, at: 0.2 },
			burst(0.2, 0.12, 1, 800, 3200),
			rush(0.28, { attack: 0.05, decay: 0.26, gain: 0.35, cutoff: 600, opens: 1500 }),
		],
		loudness: -8.5,
	}),
	"swing-staff": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.05,
				decay: 0.12,
				gain: 0.8,
				cutoff: 620 + v * 80,
				opens: 1500,
				resonance: 0.4,
			}),
			...chime([79 + v], 0.04, 0.3, 0.12),
		],
		loudness: -14,
	}),
	"hit-staff": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.11, 0.9, 10), pitch: 49 + v * 2 },
			burst(0, 0.04, 0.6, 1500, 1900),
			...chime([84 + v], 0.01, 0.35, 0.22),
		],
		loudness: -11.5,
	}),
	"finish-staff": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.24, 1, 16), pitch: 42 + v },
			burst(0, 0.09, 0.8, 1000, 2600),
			...chime([77 + v, 84 + v, 89 + v], 0.05, 0.5, 0.26),
		],
		loudness: -9,
	}),
	"swing-scepter": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.03,
				decay: 0.09,
				gain: 0.75,
				cutoff: 900 + v * 90,
				opens: 2100,
				resonance: 0.4,
			}),
			...chime([84 + v], 0.03, 0.22, 0.12),
		],
		loudness: -15,
	}),
	"hit-scepter": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.08, 0.85, 9), pitch: 54 + v * 2 },
			burst(0, 0.035, 0.6, 1900, 2300),
			...chime([89 + v], 0.01, 0.28, 0.22),
		],
		loudness: -12,
	}),
	"finish-scepter": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.18, 1, 14), pitch: 46 + v },
			burst(0, 0.07, 0.8, 1300, 2900),
			...chime([82 + v, 86 + v, 91 + v], 0.04, 0.42, 0.26),
		],
		loudness: -9.5,
	}),
	"swing-trident": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.05,
				decay: 0.08,
				gain: 0.9,
				cutoff: 950 + v * 120,
				opens: 3000,
				resonance: 0.7,
			}),
			...[0, 0.018, 0.036].map((at, index) => ({
				instrument: clang(0.05, 0.05),
				pitch: 76 + v + index * 3,
				at: at + 0.03,
			})),
		],
		loudness: -13,
	}),
	"hit-trident": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.16, 0.9, 20), pitch: 43 + v },
			...[0, 0.022, 0.044].flatMap((at, index) => [
				burst(at, 0.04, 0.8 - index * 0.15, 1700 + index * 350, 2800),
				{ instrument: clang(0.07, 0.12), pitch: 77 + v + index * 4, at },
			]),
		],
		loudness: -10.5,
	}),
	"finish-trident": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.1, decay: 0.12, gain: 0.8, cutoff: 850 + v * 100, opens: 3900 }),
			{ instrument: thump(0.32, 1, 21), pitch: 36 + v, at: 0.2 },
			...[0.2, 0.225, 0.25].flatMap((at, index) => [
				burst(at, 0.09, 0.8 - index * 0.12, 1300 + index * 400, 3400),
				{ instrument: clang(0.3, 0.22), pitch: 70 + v + index * 5, at },
			]),
		],
		loudness: -9,
	}),
	/** One turn of the cords over the head: air that comes close and goes away. */
	"sling-whirl": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.09,
				decay: 0.11,
				gain: 0.9,
				cutoff: 620 + v * 70,
				opens: 1500,
				resonance: 0.8,
			}),
		],
		loudness: -16,
	}),
	"swing-sling": (v: number): Recipe => ({
		blips: [
			burst(0, 0.03, 0.7, 1500 + v * 120, 2600),
			{ instrument: thump(0.06, 0.4, 10), pitch: 56 + v },
			rush(0.015, { attack: 0.01, decay: 0.12, gain: 0.7, cutoff: 1900 + v * 160, opens: 900 }),
		],
		loudness: -13,
	}),
	"hit-sling": (v: number): Recipe => ({
		blips: [
			burst(0, 0.025, 1, 1100 + v * 90, 2600),
			{ instrument: thump(0.08, 0.9, 9), pitch: 57 + v },
			burst(0.07, 0.02, 0.35, 1900, 2800),
			{ instrument: thump(0.04, 0.25, 6), pitch: 66 + v, at: 0.07 },
		],
		loudness: -11,
	}),
	"finish-sling": (v: number): Recipe => ({
		blips: [
			burst(0, 0.06, 1, 700 + v * 60, 2400),
			{ instrument: thump(0.26, 1, 17), pitch: 40 + v },
			...[0.09, 0.15, 0.2].map((at, index) => burst(at, 0.025, 0.4 - index * 0.1, 1500, 2600)),
		],
		loudness: -9,
	}),
	/** The rim slides out of the hand's leather. */
	"chakram-ready": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.09, gain: 0.8, cutoff: 3200 + v * 200, opens: 1800 }),
			{ instrument: clang(0.12, 0.2), pitch: 84 + v, at: 0.03 },
		],
		loudness: -17,
	}),
	/** A disc that leaves: its edge sings while the air turns around it. */
	"swing-chakram": (v: number): Recipe => ({
		blips: [0, 0.07, 0.14].map((at, index) =>
			rush(at, {
				attack: 0.02,
				decay: 0.06,
				gain: 0.9 - index * 0.22,
				cutoff: 2600 + index * 300 + v * 160,
				opens: 1400,
				resonance: 3,
			}),
		),
		loudness: -13,
	}),
	"hit-chakram": (v: number): Recipe => ({
		blips: [
			burst(0, 0.03, 0.9, 2600 + v * 150, 3200),
			{ instrument: thump(0.06, 0.6, 10), pitch: 58 + v },
			{ instrument: clang(0.16, 0.35), pitch: 86 + v, at: 0.005 },
		],
		loudness: -11,
	}),
	"finish-chakram": (v: number): Recipe => ({
		blips: [
			burst(0, 0.05, 1, 2200 + v * 120, 3000),
			{ instrument: thump(0.18, 0.9, 14), pitch: 46 + v },
			{ instrument: clang(0.4, 0.45), pitch: 81 + v, at: 0.005 },
			{ instrument: clang(0.3, 0.25), pitch: 88 + v, at: 0.05 },
		],
		loudness: -9,
	}),
	/** The rim slaps into the hand and goes quiet at once. */
	"chakram-catch": (v: number): Recipe => ({
		blips: [
			burst(0, 0.02, 0.8, 1500 + v * 100, 2400),
			{ instrument: thump(0.05, 0.6, 8), pitch: 60 + v },
			{ instrument: clang(0.07, 0.3), pitch: 83 + v },
		],
		loudness: -14,
	}),
	/** Two short blades that slide along each other, higher and drier than a shield's ring. */
	"parry-short": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.1, 0.5), pitch: 91 + v },
			{ instrument: clang(0.34, 0.5), pitch: 86 + v, at: 0.09 },
			rush(0.02, {
				attack: 0.04,
				decay: 0.14,
				gain: 0.35,
				cutoff: 5200,
				opens: 1500,
				resonance: 0.6,
			}),
			...chime([93 + v], 0, 0.4, 0.3).map((blip) => ({ ...blip, at: 0.1 })),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.25 }],
		loudness: -9,
	}),
};
