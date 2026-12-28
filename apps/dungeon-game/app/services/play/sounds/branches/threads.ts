/**
 * The sounds of the spells of threads, each when it leaves the hand, on its way and where it lands. Threads are
 * plucked as strings, over a whisper of cloth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { bell, burst, chime, clang, crackle, growl, rush, thump } from "../recipe";

import { after } from "./gestures";

/** A string that is plucked: a short snap and a tone that dies at once. */
function pluck(at: number, pitch: number, gain: number, decay = 0.16): Blip[] {
	return [
		{ instrument: bell(decay, gain), pitch, at },
		{ instrument: thump(decay * 0.5, gain * 0.5, 5), pitch: pitch - 12, at },
		burst(at, 0.014, gain * 0.5, 3600, 1200),
	];
}

/** Several strings one after another. */
function strum(at: number, pitches: ReadonlyArray<number>, gap: number, gain: number): Blip[] {
	return pitches.flatMap((pitch, index) => pluck(at + index * gap, pitch, gain));
}

/** The recipes of the spells of threads, each given the number of its variant to shift by. */
export const threads = {
	"needle-cast": (v: number): Recipe => ({
		blips: [
			...strum(0, [76 + v, 83 + v], 0.035, 0.5),
			rush(0, { attack: 0.01, decay: 0.12, gain: 0.4, cutoff: 2600, opens: 2200 }),
		],
		loudness: -14,
	}),
	"needle-flight": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.2, gain: 0.3, cutoff: 3400, opens: -1200 }),
			{ instrument: bell(0.2, 0.1), pitch: 88 + v },
		],
		loudness: -26,
	}),
	"needle-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.03, 0.7, 4200, 1800),
			{ instrument: thump(0.08, 0.7, 10), pitch: 52 + v },
			...pluck(0.02, 71 + v, 0.5, 0.2),
		],
		loudness: -12.5,
	}),
	"web-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.22, gain: 0.5, cutoff: 900, opens: 2400 }),
			...strum(0.06, [59 + v, 64 + v, 69 + v, 74 + v], 0.03, 0.4),
		],
		loudness: -13,
	}),
	"web-flight": (v: number): Recipe => ({
		blips: [0, 0.21, 0.47].flatMap((at, index) => pluck(at, 66 + v + index * 2, 0.12, 0.1)),
		loudness: -26,
	}),
	"web-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.1, 0.6, 1500, 1500),
			{ instrument: thump(0.16, 0.7, 9), pitch: 42 + v },
			...strum(0.03, [74 + v, 69 + v, 66 + v, 62 + v], 0.045, 0.45),
		],
		loudness: -11.5,
	}),
	"tied-fates-cast": (v: number): Recipe => ({
		blips: [
			...strum(0, [50 + v, 57 + v, 62 + v, 66 + v, 69 + v, 74 + v], 0.055, 0.45),
			...after(0.3, chime([81 + v, 86 + v], 0.08, 0.7, 0.2)),
			rush(0, { attack: 0.25, decay: 0.3, gain: 0.3, cutoff: 700, opens: 1900 }),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.32 }],
		loudness: -10.5,
	}),
	"tied-fates-flight": (v: number): Recipe => ({
		blips: [...pluck(0, 57 + v, 0.18, 0.4), ...pluck(0.32, 64 + v, 0.14, 0.4)],
		loudness: -23,
	}),
	"tied-fates-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.14, 0.8, 12), pitch: 45 + v },
			...pluck(0, 62 + v, 0.6, 0.3),
			...pluck(0.05, 69 + v, 0.45, 0.3),
			burst(0, 0.05, 0.5, 2600, 1400),
		],
		loudness: -11,
	}),
	"giant-spider-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.7, gain: 0.35, from: -4, time: 0.4 }),
				pitch: 38 + v,
			},
			...strum(0.05, [57 + v, 60 + v, 64 + v, 69 + v, 72 + v, 76 + v, 81 + v], 0.07, 0.4),
			...crackle(0.5, 8, 0.35, 0.3, 2200, v),
			...after(0.62, chime([69 + v, 76 + v], 0.1, 0.8, 0.25)),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -9.5,
	}),
	"giant-spider-flight": (v: number): Recipe => ({
		blips: [
			...pluck(0, 74 + v, 0.35, 0.12),
			rush(0, { attack: 0.03, decay: 0.16, gain: 0.4, cutoff: 1500, opens: 1700 }),
		],
		loudness: -17,
	}),
	"giant-spider-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.1, 0.8, 11), pitch: 47 + v },
			{ instrument: clang(0.04, 0.2), pitch: 79 + v },
			...strum(0.02, [71 + v, 66 + v], 0.04, 0.4),
			burst(0, 0.07, 0.4, 1800, 1300),
		],
		loudness: -12,
	}),
} as const;
