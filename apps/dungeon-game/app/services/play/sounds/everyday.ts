/**
 * The sounds of the first floors, the town and the menus, heard on every trip. They are the ones got
 * ready as soon as the browser allows any audio.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "./recipe";

import { chime, clang, cry, growl, noise, strike, thump } from "./recipe";

/** Their recipes, each given the number of its variant to shift by. */
export const everyday = {
	step: (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.002, 0.045, 0.5, { type: "lowpass", cutoff: 650 + v * 90 }),
				pitch: 60,
			},
			{
				instrument: {
					oscillators: [{ waveform: "sine" }],
					envelope: strike(0.001, 0.05),
					sweep: { from: 7, time: 0.02 },
					gain: 0.35,
				},
				pitch: 38 + v,
			},
		],
	}),
	swing: (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.035, 0.13, 0.9, {
					type: "bandpass",
					cutoff: 1100 + v * 160,
					resonance: 0.45,
					envelope: 2600,
				}),
				pitch: 60,
			},
		],
	}),
	spin: (v: number): Recipe => ({
		blips: [0, 0.25].map((at) => ({
			instrument: noise(0.08, 0.22, 1, {
				type: "bandpass",
				cutoff: 700 + v * 120 + at * 1200,
				resonance: 0.5,
				envelope: 3000,
			}),
			pitch: 60,
			at,
		})),
	}),
	hit: (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.001, 0.09, 0.8, { type: "lowpass", cutoff: 900, envelope: 3500 }),
				pitch: 60,
			},
			{ instrument: thump(0.16, 0.8, 18), pitch: 40 + v },
		],
	}),
	armor: (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.12, 0.4), pitch: 66 + v },
			{ instrument: thump(0.08, 0.4, 9), pitch: 46 + v },
		],
	}),
	weak: (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.001, 0.07, 0.6, { type: "bandpass", cutoff: 2600, envelope: 2400 }),
				pitch: 60,
			},
			...chime([74 + v, 81 + v], 0.045, 0.16, 0.5),
		],
	}),
	resisted: (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.13, 0.7, 5), pitch: 34 + v },
			{ instrument: noise(0.002, 0.08, 0.5, { type: "lowpass", cutoff: 420 }), pitch: 60 },
		],
	}),
	immune: (v: number): Recipe => ({
		blips: chime([65 + v, 59 + v], 0.08, 0.26, 0.55),
		effects: [{ type: "reverb", size: 0.3, mix: 0.25 }],
	}),
	/** A shield that cries out: a throat of bronze that climbs and breaks, over everything else in the room. */
	"shield-scream": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.02, decay: 0.5, gain: 0.7, from: -9, time: 0.16 }),
				pitch: 84 + v,
			},
			{
				instrument: growl({ attack: 0.02, decay: 0.42, gain: 0.45, from: -7, time: 0.14 }),
				pitch: 60 + v,
			},
			{ instrument: clang(0.5, 0.35), pitch: 79 + v, at: 0.04 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
	}),
	"shield-ring": (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.06, 0.3, 0.7, {
					type: "lowpass",
					cutoff: 500 + v * 60,
					envelope: 1900,
				}),
				pitch: 60,
			},
		],
	}),
	"shield-bash": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.16, 0.8, 9), pitch: 40 + v },
			{ instrument: clang(0.24, 0.5), pitch: 67 + v },
		],
	}),
	"shield-store": (v: number): Recipe => ({
		blips: [{ instrument: thump(0.2, 0.5, 5), pitch: 45 + v }, ...chime([71 + v], 0, 0.3, 0.25)],
	}),
	"shield-release": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.5, 0.9, 12), pitch: 31 + v },
			{ instrument: noise(0.002, 0.4, 0.8, { type: "lowpass", cutoff: 900 }), pitch: 60 },
			...chime([71 + v, 76 + v, 83 + v], 0.05, 0.5, 0.25),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
	}),
	"shield-venom": (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.03, 0.24, 0.6, { type: "highpass", cutoff: 3200 + v * 200 }),
				pitch: 60,
			},
		],
	}),
	"shield-feathers": (v: number): Recipe => ({
		blips: [0, 0.035, 0.07].map((at, index) => ({
			instrument: clang(0.07, 0.35),
			pitch: 88 + v + index * 3,
			at,
		})),
	}),
	block: (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.32, 0.55), pitch: 76 + v },
			{ instrument: noise(0.001, 0.05, 0.5), pitch: 60 },
		],
		effects: [{ type: "reverb", size: 0.3, mix: 0.2 }],
	}),
	parry: (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.5, 0.6), pitch: 83 + v },
			...chime([88 + v, 95 + v], 0.08, 0.4, 0.35),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.35 }],
	}),
	break: (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.25, 0.6), pitch: 58 + v },
			{ instrument: noise(0.001, 0.22, 0.8, { type: "lowpass", cutoff: 2200 }), pitch: 60 },
		],
	}),
	shatter: (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.8, 16), pitch: 36 + v },
			{ instrument: noise(0.001, 0.2, 0.9, { type: "bandpass", cutoff: 1800 }), pitch: 60 },
			{ instrument: clang(0.4, 0.6), pitch: 62 + v },
			...[0.22, 0.36, 0.55, 0.68].map((at, index) => ({
				instrument: clang(0.09, 0.32 - index * 0.06),
				pitch: 79 + ((index * 5 + v * 2) % 9),
				at,
			})),
		],
		effects: [{ type: "reverb", size: 0.35, mix: 0.2 }],
	}),
	wound: (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 1, 14), pitch: 34 + v },
			{ instrument: noise(0.001, 0.14, 0.7, { type: "lowpass", cutoff: 1200 }), pitch: 60 },
		],
	}),
	tired: (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.05, 0.16, 0.35, { type: "bandpass", cutoff: 520 + v * 40 }),
				pitch: 60,
			},
		],
	}),
	shot: (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.09, 0.35, 12), pitch: 57 + v },
			{ instrument: noise(0.01, 0.1, 0.4, { type: "highpass", cutoff: 1800 }), pitch: 60 },
		],
	}),
	fall: (v: number): Recipe => ({
		blips: [0, 0.09, 0.2, 0.28].map((at, index) => ({
			instrument: noise(0.001, 0.05, 0.6, {
				type: "bandpass",
				cutoff: 1500 - index * 260 + v * 70,
			}),
			pitch: 60,
			at,
		})),
	}),
	crystal: (v: number): Recipe => ({
		blips: chime([84 + v, 88 + v, 91 + v, 96 + v], 0.11, 0.28, 0.4),
		effects: [{ type: "reverb", size: 0.5, mix: 0.3 }],
	}),
	cursor: (v: number): Recipe => ({ blips: chime([79 + v], 0, 0.05, 0.3) }),
	accept: (v: number): Recipe => ({ blips: chime([74 + v, 81 + v], 0.07, 0.14, 0.35) }),
	ready: (v: number): Recipe => ({ blips: chime([79 + v, 86 + v], 0.09, 0.2, 0.4) }),
	"link-open": (v: number): Recipe => ({
		blips: [
			...chime([91 + v, 98 + v], 0.03, 0.13, 0.5),
			{ instrument: clang(0.05, 0.12), pitch: 98 + v },
		],
	}),
	"link-taken": (v: number): Recipe => ({
		blips: [
			...chime([79 + v, 86 + v, 91 + v], 0.05, 0.16, 0.45),
			{ instrument: thump(0.1, 0.35, 10), pitch: 50 + v },
		],
	}),
	secret: (v: number): Recipe => ({
		blips: chime([67 + v, 71 + v, 74 + v, 79 + v, 83 + v, 86 + v], 0.09, 0.3, 0.4),
		effects: [{ type: "reverb", size: 0.4, mix: 0.25 }],
	}),
	"drink-mana": (v: number): Recipe => ({
		blips: chime([74 + v, 79 + v, 86 + v], 0.14, 0.3, 0.45),
	}),
	"drink-stamina": (v: number): Recipe => ({
		blips: chime([60 + v, 67 + v, 72 + v, 79 + v], 0.08, 0.2, 0.45),
	}),
	drink: (v: number): Recipe => ({ blips: chime([67 + v, 72 + v, 76 + v], 0.16, 0.24, 0.45) }),
	door: (v: number): Recipe => ({
		blips: [
			{ instrument: noise(0.03, 0.2, 0.3, { type: "lowpass", cutoff: 420 + v * 50 }), pitch: 60 },
		],
	}),
	"house-door": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.04, 0.22), pitch: 70 + v },
			...[0.12, 0.2, 0.27, 0.36].map((at, index) => ({
				instrument: noise(0.012, 0.06, 0.3, {
					type: "bandpass",
					cutoff: 420 + index * 90 + v * 40,
					resonance: 0.75,
				}),
				pitch: 60,
				at,
			})),
			{ instrument: thump(0.12, 0.4, 7), pitch: 38 + v, at: 0.5 },
		],
	}),
	"locked-door": (v: number): Recipe => ({
		blips: [0, 0.2].flatMap((at) => [
			{ instrument: clang(0.05, 0.25), pitch: 62 + v, at },
			{ instrument: thump(0.07, 0.45, 5), pitch: 43 + v, at: at + 0.03 },
		]),
	}),
	talk: (v: number): Recipe => ({
		blips: [0, 0.11, 0.2, 0.33].map((at, index) => ({
			instrument: {
				oscillators: [{ waveform: "triangle" }],
				envelope: strike(0.006, 0.07),
				gain: 0.45,
			},
			pitch: 64 + v + [0, 4, 2, 5][index]!,
			at,
		})),
	}),
	"step-grass": (v: number): Recipe => ({
		blips: [0, 0.05].map((at, index) => ({
			instrument: noise(0.012, 0.045, 0.32 - index * 0.1, {
				type: "bandpass",
				cutoff: 2300 + v * 300 - index * 500,
			}),
			pitch: 60,
			at,
		})),
	}),
	"step-stone": (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.001, 0.028, 0.5, { type: "bandpass", cutoff: 1300 + v * 140 }),
				pitch: 60,
			},
			{ instrument: thump(0.03, 0.2, 6), pitch: 50 + v },
		],
	}),
	coins: (v: number): Recipe => ({
		blips: [0, 0.09, 0.16, 0.27, 0.35, 0.48].map((at, index) => ({
			instrument: clang(0.09, 0.2),
			pitch: 84 + v + [0, 5, 2, 7, 4, 9][index]!,
			at,
		})),
	}),
	repair: (v: number): Recipe => ({
		blips: [0, 0.42, 0.84].flatMap((at, index) => [
			{ instrument: clang(0.2, 0.34), pitch: 74 + v + (index === 2 ? 3 : 0), at },
			{ instrument: thump(0.06, 0.4, 6), pitch: 45 + v, at },
		]),
		effects: [{ type: "reverb", size: 0.35, mix: 0.2 }],
	}),
	buy: (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.08, 0.2), pitch: 86 + v },
			{ instrument: clang(0.08, 0.2), pitch: 91 + v, at: 0.1 },
			...chime([72 + v, 79 + v], 0.16, 0.35, 0.3).map((blip) => ({ ...blip, at: blip.at! + 0.26 })),
		],
	}),
	refuse: (v: number): Recipe => ({
		blips: [0, 0.22].map((at, index) => ({
			instrument: {
				oscillators: [{ waveform: "triangle" }, { waveform: "square", gain: 0.2 }],
				envelope: strike(0.004, 0.13),
				filter: { type: "lowpass", cutoff: 900 },
				gain: 0.5,
			},
			pitch: 52 + v - index * 4,
			at,
		})),
	}),
	worn: (v: number): Recipe => ({
		blips: [
			...[0, 0.05, 0.13].map((at, index) => ({
				instrument: noise(0.001, 0.03, 0.4, {
					type: "bandpass",
					cutoff: 2600 - index * 500 + v * 150,
				}),
				pitch: 60,
				at,
			})),
			{ instrument: clang(0.16, 0.26), pitch: 69 + v, at: 0.2 },
			{ instrument: clang(0.2, 0.26), pitch: 68 + v, at: 0.42 },
		],
	}),
	ruined: (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.18, 0.7, 12), pitch: 36 + v },
			{ instrument: clang(0.28, 0.45), pitch: 61 + v },
			{
				instrument: noise(0.001, 0.16, 0.6, { type: "bandpass", cutoff: 1700 + v * 200 }),
				pitch: 60,
			},
			...[0.24, 0.38, 0.6, 0.72].map((at, index) => ({
				instrument: clang(0.07, 0.24 - index * 0.04),
				pitch: 80 + v - index * 4,
				at,
			})),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
	}),
	"stone-wake": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 0.3, -7), pitch: 40 + v },
			...chime(
				[55, 62, 67, 74, 79, 86].map((pitch) => pitch + v),
				0.3,
				0.5,
				0.26,
			),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.45 }],
	}),
	"stone-cut": (v: number): Recipe => ({
		blips: [
			{ instrument: noise(0.002, 0.12, 0.4, { type: "lowpass", cutoff: 900 + v * 80 }), pitch: 60 },
			...chime([74 + v, 66 + v, 57 + v], 0.12, 0.16, 0.34),
		],
	}),
	"stone-return": (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.16, 0.26, 0.5, {
					type: "bandpass",
					cutoff: 700,
					resonance: 0.4,
					envelope: 3200,
				}),
				pitch: 60,
			},
			{ instrument: thump(0.25, 0.4, 7), pitch: 36 + v, at: 0.5 },
			...chime([67 + v, 74 + v, 79 + v, 86 + v], 0.1, 0.7, 0.28).map((blip) => ({
				...blip,
				at: blip.at! + 0.5,
			})),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.45 }],
	}),
	rest: (): Recipe => ({
		blips: chime([64, 67, 72, 76, 79], 0.34, 0.7, 0.35),
		effects: [{ type: "reverb", size: 0.7, mix: 0.4 }],
	}),
	"rest-camp": (v: number): Recipe => ({
		blips: [
			...[0, 0.13, 0.31, 0.52].map((at, index) => ({
				instrument: noise(0.001, 0.025, 0.22, {
					type: "bandpass",
					cutoff: 1500 + ((index + v) % 3) * 500,
				}),
				pitch: 60,
				at,
			})),
			...chime([55 + v, 62 + v, 67 + v], 0.28, 0.55, 0.28),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.25 }],
	}),
	open: (v: number): Recipe => ({
		blips: [
			{
				instrument: noise(0.12, 0.5, 0.55, { type: "lowpass", cutoff: 320 + v * 40 }),
				pitch: 60,
			},
			{ instrument: thump(0.22, 0.45, 8), pitch: 33 + v, at: 0.9 },
			...chime([67 + v, 74 + v], 0.18, 0.5, 0.2).map((blip) => ({ ...blip, at: blip.at! + 1 })),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
	}),
	arrive: (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.3, 5), pitch: 36 + v },
			...chime([50 + v, 57 + v], 0.22, 0.6, 0.26),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
	}),
	/** The fight's music is in D, so every variant rises to that note and only its brightness changes. */
	noticed: (v: number): Recipe => ({
		blips: [81, 86].map((pitch, index) => ({
			instrument: {
				oscillators: [
					{ waveform: "square", gain: 0.5 },
					{ waveform: "triangle", gain: 0.6 },
				],
				envelope: strike(0.005, index === 0 ? 0.07 : 0.2),
				filter: { type: "lowpass", cutoff: 1500 + v * 250, envelope: 2600 },
				gain: 0.5 + index * 0.1,
			},
			pitch,
			at: index * 0.15,
		})),
		effects: [{ type: "reverb", size: 0.3, mix: 0.15 }],
	}),
	flap: (v: number): Recipe => ({
		blips: [0, 0.14, 0.28].map((at, index) => ({
			instrument: noise(0.012, 0.05, 0.42 - index * 0.08, {
				type: "bandpass",
				cutoff: 620 + v * 90 + index * 60,
				resonance: 0.3,
				envelope: 700,
			}),
			pitch: 60,
			at,
		})),
	}),
	prayer: (): Recipe => ({
		blips: chime([60, 67, 72, 79, 84, 91], 0.24, 0.9, 0.35),
		effects: [{ type: "reverb", size: 0.9, mix: 0.5 }],
	}),
	defeat: (): Recipe => ({
		blips: chime([64, 60, 57, 52], 0.42, 0.8, 0.4),
		effects: [{ type: "reverb", size: 0.8, mix: 0.45 }],
	}),
};
