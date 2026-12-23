/**
 * Every sound of the game, written as a tiny score and rendered to samples in the browser. Sounds
 * heard many times a minute have three variants, so a chain of hits does not repeat itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Effect, Instrument } from "@sdxc/synth";

import { renderScore } from "@sdxc/synth";

/** Samples per second of every rendered sound. */
export const SAMPLE_RATE = 44_100;

/** How many versions each sound has. */
export const VARIANTS = 3;

/** An instrument playing one note. */
interface Blip {
	instrument: Instrument;
	pitch: number;
	/** When it starts, in beats of half a second. */
	at?: number;
	gain?: number;
}

/** A sound: its notes and what they pass through. */
interface Recipe {
	blips: Blip[];
	effects?: Effect[];
}

/** An envelope that strikes and fades, with nothing held. */
function strike(attack: number, decay: number): Instrument["envelope"] {
	return { attack, decay, sustain: 0, release: 0.03 };
}

/** A puff of noise, the base of steps, cuts and impacts. */
function noise(
	attack: number,
	decay: number,
	gain: number,
	filter?: Instrument["filter"],
): Instrument {
	return {
		oscillators: [{ waveform: "noise" }],
		envelope: strike(attack, decay),
		gain,
		...(filter === undefined ? {} : { filter }),
	};
}

/** A soft bell. */
function bell(decay: number, gain: number): Instrument {
	return {
		oscillators: [
			{ waveform: "sine", gain: 0.7 },
			{ waveform: "triangle", gain: 0.25, octave: 1 },
		],
		envelope: strike(0.002, decay),
		gain,
	};
}

/** A tone that drops as it starts, which gives weight to a hit. */
function thump(decay: number, gain: number, from: number): Instrument {
	return {
		oscillators: [{ waveform: "square", gain: 0.5 }, { waveform: "sine" }],
		envelope: strike(0.001, decay),
		sweep: { from, time: 0.035 },
		gain,
	};
}

/** Metal against metal. */
function clang(decay: number, gain: number): Instrument {
	return {
		oscillators: [
			{ waveform: "square", gain: 0.3 },
			{ waveform: "triangle", gain: 0.6, detune: 37, octave: 1 },
			{ waveform: "sine", gain: 0.5, detune: -61, octave: 2 },
		],
		envelope: strike(0.001, decay),
		filter: { type: "highpass", cutoff: 500 },
		gain,
	};
}

/** Bells one after another. */
function chime(pitches: number[], gap: number, decay: number, gain: number): Blip[] {
	return pitches.map((pitch, index) => ({ instrument: bell(decay, gain), pitch, at: index * gap }));
}

/** The recipes, each given the number of its variant to shift by. */
const recipes = {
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

/** The name of a sound. */
export type SoundName = keyof typeof recipes;

/** Every sound, in the order they are prepared. */
export const SOUND_NAMES = Object.keys(recipes) as SoundName[];

/** Renders one variant of a sound. */
export function renderSound(name: SoundName, variant: number): Float32Array {
	let { blips, effects = [] } = recipes[name](variant);
	return renderScore({
		tempo: 120,
		seed: 40 + variant,
		tracks: blips.map(({ at = 0, gain = 1, instrument, pitch }) => ({
			instrument,
			gain,
			notes: [{ at, length: 0.9, pitch }],
		})),
		effects,
	});
}
