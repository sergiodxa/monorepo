/**
 * The sounds of the spells of sound, each when it leaves the hand, on its way and where it lands: a call that comes
 * back weaker, a drum as big as the sky, a bell nobody stops, and the hooves and the spit of a llama.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { bell, burst, chime, cry, rush, thump } from "../recipe";

/** A note that comes back twice, softer each time. */
function returning(pitch: number, at: number, gain: number): Blip[] {
	return [1, 0.5, 0.25].map((share, index) => ({
		instrument: bell(0.22, gain * share),
		pitch,
		at: at + index * 0.12,
	}));
}

/** A drum: the skin, and the room behind it. */
function drum(at: number, pitch: number, gain: number): Blip[] {
	return [
		{ instrument: thump(0.34, gain, 12), pitch, at },
		burst(at, 0.22, gain * 0.7, 420, 900),
		{ instrument: bell(0.5, gain * 0.3), pitch: pitch + 24, at: at + 0.02 },
	];
}

/** The hum of a llama: short, through the nose, and with a question at its end. */
function hum(at: number, pitch: number, gain: number): Blip[] {
	return [
		{ instrument: cry({ attack: 0.05, decay: 0.16, gain, cutoff: 700, from: -2 }), pitch, at },
		{
			instrument: cry({ attack: 0.04, decay: 0.22, gain, cutoff: 900, from: -4, time: 0.16 }),
			pitch: pitch + 4,
			at: at + 0.17,
		},
	];
}

/** The recipes of the spells of sound, each given the number of its variant to shift by. */
export const sound = {
	"echo-wave-cast": (v: number): Recipe => ({
		blips: [
			...returning(74 + v * 2, 0, 0.8),
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.5, cutoff: 1200, opens: 2000 }),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -13,
	}),
	"echo-wave-flight": (v: number): Recipe => ({
		blips: [{ instrument: bell(0.18, 0.4), pitch: 69 + v * 2 }],
		loudness: -21,
	}),
	"echo-wave-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.07, 0.6, 9), pitch: 55 + v },
			{ instrument: bell(0.26, 0.6), pitch: 79 + v * 2 },
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.25 }],
		loudness: -14,
	}),
	"boom-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.07, decay: 0.05, gain: 0.7, cutoff: 500 + v * 40, opens: 1400 }),
			{ instrument: thump(0.12, 0.6, 7), pitch: 40 + v, at: 0.04 },
		],
		loudness: -14,
	}),
	"boom-flight": (v: number): Recipe => ({
		blips: [{ instrument: thump(0.14, 0.5, 5), pitch: 36 + v }],
		loudness: -21,
	}),
	"boom-impact": (v: number): Recipe => ({
		blips: [
			...drum(0, 31 + v, 1),
			rush(0.05, { attack: 0.03, decay: 0.5, gain: 0.45, cutoff: 600, opens: 700 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.22 }],
		loudness: -8.5,
	}),
	"resonance-cast": (v: number): Recipe => ({
		blips: [
			...chime([55 + v, 62 + v, 67 + v, 74 + v], 0.22, 0.6, 0.35),
			...drum(0.95, 38 + v, 0.6),
			{ instrument: bell(1.1, 0.8), pitch: 62 + v, at: 0.95 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.35 }],
		loudness: -10,
	}),
	"resonance-flight": (v: number): Recipe => ({
		blips: [{ instrument: bell(0.7, 0.4), pitch: 55 + v }],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -22,
	}),
	"resonance-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.45, 0.7), pitch: 74 + v * 2 },
			{ instrument: bell(0.35, 0.3), pitch: 81 + v * 2, at: 0.03 },
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.3 }],
		loudness: -14.5,
	}),
	"celestial-llama-cast": (v: number): Recipe => ({
		blips: [
			...chime([79 + v, 83 + v, 86 + v, 91 + v, 95 + v], 0.18, 0.5, 0.3),
			rush(0.2, { attack: 0.6, decay: 0.3, gain: 0.4, cutoff: 900, opens: 2200 }),
			...hum(1.15, 62 + v, 0.8),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -10,
	}),
	"celestial-llama-flight": (v: number): Recipe => ({
		blips: hum(0, 60 + v, 0.6),
		loudness: -18,
	}),
	"celestial-llama-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.05, 0.7, 2600, 1500),
			rush(0.01, { attack: 0.01, decay: 0.09, gain: 0.7, cutoff: 1500 + v * 90, opens: 1800 }),
			{ instrument: thump(0.06, 0.5, 14), pitch: 52 + v, at: 0.02 },
		],
		loudness: -13,
	}),
} as const;
