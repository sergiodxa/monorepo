/**
 * The small sounds of the air of a floor: a drop, an ember, a stone that settles. They come now and then,
 * far away and never in step, so none has the shape of a warning: no growl, no bell, no quick series.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "./recipe";

import { crackle, noise, rush, strike } from "./recipe";

/** How loud all of them are; each place plays them much lower. */
const LOUDNESS = -24;

/** The recipes, each given the number of its variant to shift by. */
export const air = {
	"air-drop": (v: number): Recipe => ({
		blips: [
			{
				instrument: {
					oscillators: [{ waveform: "sine" }],
					envelope: strike(0.003, 0.09),
					sweep: { from: -9, time: 0.03 },
					gain: 0.6,
				},
				pitch: 84 + v * 2,
			},
		],
		effects: [{ type: "reverb", size: 0.75, mix: 0.45 }],
		loudness: LOUDNESS,
	}),
	"air-sift": (v: number): Recipe => ({
		blips: [0, 0.3, 0.75].map((at, index) =>
			rush(at, {
				attack: 0.12,
				decay: 0.5,
				gain: 0.5 - index * 0.12,
				cutoff: 1900 + v * 260 - index * 300,
				resonance: 0.1,
			}),
		),
		loudness: LOUDNESS,
	}),
	"air-pebble": (v: number): Recipe => ({
		blips: [0, 0.34 + v * 0.05, 0.52 + v * 0.03].map((at, index) => ({
			instrument: noise(0.001, 0.03, 0.7 - index * 0.2, {
				type: "bandpass",
				cutoff: 1100 + v * 120 - index * 90,
				resonance: 0.8,
			}),
			pitch: 60,
			at,
		})),
		effects: [{ type: "reverb", size: 0.6, mix: 0.35 }],
		loudness: LOUDNESS,
	}),
	"air-timber": (v: number): Recipe => ({
		blips: [0, 0.5 + v * 0.06].map((at, index) => ({
			instrument: {
				oscillators: [
					{ waveform: "saw", gain: 0.5 },
					{ waveform: "noise", gain: 0.5 },
				],
				envelope: strike(0.18, 0.3),
				filter: { type: "bandpass", cutoff: 260 + v * 30, resonance: 0.7 },
				sweep: { from: index === 0 ? -2 : 1.5, time: 0.3 },
				gain: 0.6 - index * 0.2,
			},
			pitch: 36 + v,
			at,
		})),
		effects: [{ type: "reverb", size: 0.5, mix: 0.3 }],
		loudness: LOUDNESS,
	}),
	"air-ember": (v: number): Recipe => ({
		blips: crackle(0, 3 + v, 0.5, 0.6, 2300 + v * 200, v),
		loudness: LOUDNESS,
	}),
	"air-rustle": (v: number): Recipe => ({
		blips: [0, 0.22, 0.6].map((at, index) =>
			rush(at + v * 0.03, {
				attack: 0.08,
				decay: 0.25,
				gain: 0.6 - index * 0.15,
				cutoff: 2700 + v * 250,
				resonance: 0,
			}),
		),
		loudness: LOUDNESS,
	}),
	"air-cricket": (v: number): Recipe => ({
		blips: Array.from({ length: 9 + v * 2 }, (_, index) => ({
			instrument: {
				oscillators: [{ waveform: "sine" }],
				envelope: strike(0.008, 0.02),
				gain: 0.5 * Math.min(1, (index + 1) / 5),
			},
			pitch: 105 + v,
			at: index * 0.09,
		})),
		loudness: LOUDNESS,
	}),
	"air-cloth": (v: number): Recipe => ({
		blips: [0, 0.2, 0.46].map((at, index) =>
			rush(at + v * 0.03, {
				attack: 0.04,
				decay: 0.14,
				gain: 0.6 - index * 0.12,
				cutoff: 520 + v * 60,
				resonance: 0.1,
			}),
		),
		loudness: LOUDNESS,
	}),
	"air-ice": (v: number): Recipe => ({
		blips: [0, 0.13 + v * 0.04].map((at, index) => ({
			instrument: {
				oscillators: [
					{ waveform: "sine", gain: 0.6 },
					{ waveform: "noise", gain: 0.4 },
				],
				envelope: strike(0.001, 0.05),
				filter: { type: "highpass", cutoff: 1500 },
				sweep: { from: 14, time: 0.012 },
				gain: 0.6 - index * 0.25,
			},
			pitch: 93 + v * 2 - index * 5,
			at,
		})),
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: LOUDNESS,
	}),
	"air-cog": (v: number): Recipe => ({
		blips: [0, 0.37 + v * 0.08].map((at, index) => ({
			instrument: noise(0.002, 0.07, 0.8 - index * 0.35, {
				type: "bandpass",
				cutoff: 330 + v * 40,
				resonance: 0.85,
			}),
			pitch: 60,
			at,
		})),
		effects: [{ type: "reverb", size: 0.6, mix: 0.35 }],
		loudness: LOUDNESS,
	}),
	"air-chain": (v: number): Recipe => ({
		blips: [0, 0.11, 0.31 + v * 0.04, 0.39 + v * 0.05].map((at, index) => ({
			instrument: {
				oscillators: [
					{ waveform: "triangle", gain: 0.5 },
					{ waveform: "sine", gain: 0.5, detune: 640 },
				],
				envelope: strike(0.002, 0.05),
				gain: 0.5 - index * 0.08,
			},
			pitch: 79 + v + (index % 2) * 4,
			at,
		})),
		effects: [{ type: "reverb", size: 0.7, mix: 0.45 }],
		loudness: LOUDNESS,
	}),
};
