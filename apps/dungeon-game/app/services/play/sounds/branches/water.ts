/**
 * The sounds of the spells of water, each when it leaves the hand, on its way and where it lands. Water is bubbles
 * that rise in pitch as they pop, over a wash of noise; the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { burst, crackle, growl, rush, strike, thump } from "../recipe";

/** The semitones between one bubble and the next, uneven enough to never sound like a scale. */
const STEPS = [0, 7, 3, 12, 5, 9, 2, 14] as const;

/** Bubbles that pop one after another, each a drop of sound that rises as it closes; a lower pitch is a larger one. */
function bubbles(
	at: number,
	{ count, gain, pitch, spread }: { count: number; gain: number; pitch: number; spread: number },
	v: number,
): Blip[] {
	return Array.from({ length: count }, (_, index) => ({
		instrument: {
			oscillators: [{ waveform: "sine" as const }],
			envelope: strike(0.006, 0.05 + ((index * 3 + v) % 4) * 0.014),
			sweep: { from: -11 - ((index * 5 + v) % 5), time: 0.045 },
			gain: gain * (0.7 + ((index * 7 + v) % 5) * 0.08),
		},
		pitch: pitch + STEPS[(index * 3 + v) % STEPS.length]!,
		at: at + (spread * (index + ((index * 11 + v * 5) % 7) / 9)) / count,
	}));
}

/** The recipes of the spells of water, each given the number of its variant to shift by. */
export const water = {
	"water-jet-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.7, cutoff: 1500 + v * 100, opens: 1800 }),
			...bubbles(0, { count: 4, spread: 0.14, gain: 0.5, pitch: 70 }, v),
		],
		loudness: -13,
	}),
	"water-jet-flight": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.3, gain: 0.5, cutoff: 1900 + v * 100, resonance: 0.6 }),
			...bubbles(0.04, { count: 5, spread: 0.26, gain: 0.35, pitch: 76 }, v),
		],
		loudness: -20,
	}),
	"water-jet-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.12, 0.8, 1700 + v * 120, 1800),
			{ instrument: thump(0.08, 0.45, 9), pitch: 50 + v },
			...bubbles(0.05, { count: 6, spread: 0.26, gain: 0.45, pitch: 72 }, v),
		],
		loudness: -11.5,
	}),
	"geyser-cast": (v: number): Recipe => ({
		blips: [
			...bubbles(0, { count: 10, spread: 0.7, gain: 0.5, pitch: 48 }, v),
			...bubbles(0.35, { count: 9, spread: 0.4, gain: 0.45, pitch: 58 }, v),
			{ instrument: growl({ attack: 0.45, decay: 0.3, gain: 0.25, cutoff: 200 }), pitch: 30 + v },
		],
		loudness: -13,
	}),
	"geyser-flight": (v: number): Recipe => ({
		blips: bubbles(0, { count: 9, spread: 0.6, gain: 0.5, pitch: 54 }, v),
		loudness: -18,
	}),
	"geyser-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.26, 0.9, 14), pitch: 36 + v },
			rush(0, { attack: 0.03, decay: 0.5, gain: 0.95, cutoff: 1300 + v * 80, opens: 2200 }),
			burst(0.02, 0.4, 0.6, 2600, 900),
			...crackle(0.35, 9, 0.5, 0.25, 3400, v),
			...bubbles(0.42, { count: 6, spread: 0.4, gain: 0.35, pitch: 66 }, v),
		],
		loudness: -9.5,
	}),
	"tidal-wave-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.7, decay: 0.9, gain: 0.95, cutoff: 380 + v * 40, opens: 1900 }),
			rush(0.5, { attack: 0.35, decay: 0.9, gain: 0.6, cutoff: 2300, opens: -1300 }),
			{ instrument: growl({ attack: 0.6, decay: 0.9, gain: 0.35, cutoff: 190 }), pitch: 29 + v },
			...bubbles(0.2, { count: 9, spread: 1.1, gain: 0.3, pitch: 56 }, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.25 }],
		loudness: -9.5,
	}),
	"tidal-wave-flight": (v: number): Recipe => ({
		blips: [
			...[0, 0.5, 1].map((at) =>
				rush(at, { attack: 0.35, decay: 0.45, gain: 0.75, cutoff: 620 + v * 50, opens: 900 }),
			),
			...bubbles(0.1, { count: 10, spread: 1.3, gain: 0.28, pitch: 60 }, v),
		],
		loudness: -17,
	}),
	"tidal-wave-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 0.8, 12), pitch: 34 + v },
			burst(0, 0.4, 0.95, 1100 + v * 90, 2300),
			rush(0.12, { attack: 0.05, decay: 0.7, gain: 0.55, cutoff: 2500, opens: -1500 }),
			...bubbles(0.3, { count: 7, spread: 0.5, gain: 0.3, pitch: 64 }, v),
		],
		loudness: -9.5,
	}),
	"cyclops-cast": (v: number): Recipe => ({
		blips: [
			...bubbles(0, { count: 14, spread: 1, gain: 0.45, pitch: 46 }, v),
			rush(0.4, { attack: 0.4, decay: 0.6, gain: 0.8, cutoff: 700 + v * 60, opens: 1800 }),
			{
				instrument: growl({ attack: 0.25, decay: 0.9, gain: 0.8, from: -6, time: 0.4 }),
				pitch: 33 + v,
				at: 0.8,
			},
			{ instrument: thump(0.5, 0.9, 12), pitch: 28 + v, at: 1 },
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.3 }],
		loudness: -9.5,
	}),
	"cyclops-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.12, decay: 0.45, gain: 0.7, from: -4, time: 0.25 }),
				pitch: 36 + v,
			},
			...bubbles(0.1, { count: 4, spread: 0.3, gain: 0.25, pitch: 52 }, v),
		],
		loudness: -16.5,
	}),
	"cyclops-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.42, 1, 15), pitch: 29 + v },
			burst(0, 0.3, 0.9, 1500 + v * 100, 1700),
			...crackle(0.03, 6, 0.3, 0.35, 1900, v),
			...bubbles(0.18, { count: 6, spread: 0.4, gain: 0.35, pitch: 60 }, v),
		],
		loudness: -9.5,
	}),
} as const;
