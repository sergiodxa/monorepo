/**
 * The sounds of protection: bronze that rings when a shield opens, takes its place or is struck, the snakes and the
 * stone of a gaze, and marble that cracks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

/** A shield of bronze that is struck: a low ring with a high one over it. */
function bronze(at: number, pitch: number, gain: number): Blip[] {
	return [
		{ instrument: clang(0.26, gain * 0.6), pitch, at },
		{ instrument: bell(0.7, gain * 0.35), pitch: pitch + 12, at },
		{ instrument: thump(0.12, gain * 0.7, 10), pitch: pitch - 19, at },
	];
}

/** Stone that drags and settles. */
function stone(at: number, gain: number, v: number): Blip[] {
	return [
		{ instrument: thump(0.18, gain, 9), pitch: 36 + v, at },
		burst(at, 0.16, gain * 0.55, 520 + v * 30, 900),
		...crackle(at + 0.03, 4, 0.16, gain * 0.35, 1300, v),
	];
}

/** The hiss of many snakes. */
function hiss(at: number, decay: number, gain: number): Blip {
	return rush(at, { attack: 0.12, decay, gain, cutoff: 3400, opens: 5200 });
}

/** The recipes of the spells of protection, each given the number of its variant to shift by. */
export const protection = {
	"barrier-cast": (v: number): Recipe => ({
		blips: [
			...bronze(0, 62 + v, 0.6),
			{ instrument: bell(0.8, 0.3), pitch: 81 + v, at: 0.06 },
			{ instrument: bell(0.7, 0.22), pitch: 86 + v, at: 0.12 },
			rush(0, { attack: 0.03, decay: 0.24, gain: 0.35, cutoff: 900, opens: 2600 }),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.25 }],
		loudness: -13,
	}),
	"barrier-flight": (v: number): Recipe => ({
		blips: [{ instrument: bell(0.3, 0.3), pitch: 76 + v }],
		loudness: -23,
	}),
	"barrier-impact": (v: number): Recipe => ({
		blips: [...bronze(0, 67 + v, 0.9), burst(0, 0.05, 0.5, 2600, 1800)],
		effects: [{ type: "reverb", size: 0.3, mix: 0.2 }],
		loudness: -13,
	}),
	"shield-wall-cast": (v: number): Recipe => ({
		blips: [
			...stone(0, 0.7, v),
			...bronze(0.04, 55 + v, 0.5),
			...bronze(0.12, 57 + v, 0.5),
			...bronze(0.2, 60 + v, 0.55),
			...bronze(0.3, 55 + v, 0.6),
		],
		effects: [{ type: "reverb", size: 0.45, mix: 0.22 }],
		loudness: -11,
	}),
	"shield-wall-flight": (v: number): Recipe => ({
		blips: [{ instrument: clang(0.1, 0.4), pitch: 60 + v }],
		loudness: -23,
	}),
	"shield-wall-impact": (v: number): Recipe => ({
		blips: [...bronze(0, 57 + v, 0.9), { instrument: thump(0.16, 0.7, 12), pitch: 38 + v }],
		loudness: -13,
	}),
	"medusa-gaze-cast": (v: number): Recipe => ({
		blips: [
			hiss(0, 0.7, 0.7),
			hiss(0.18, 0.6, 0.6),
			{
				instrument: cry({ attack: 0.25, decay: 0.8, gain: 0.35, cutoff: 1500, from: 4, time: 0.6 }),
				pitch: 58 + v,
			},
			{
				instrument: cry({ attack: 0.25, decay: 0.8, gain: 0.3, cutoff: 1500, from: 4, time: 0.6 }),
				pitch: 64 + v,
				at: 0.04,
			},
			...stone(0.36, 0.7, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -11,
	}),
	"medusa-gaze-flight": (v: number): Recipe => ({
		blips: [hiss(0, 0.3 + v * 0.02, 0.5)],
		loudness: -23,
	}),
	"medusa-gaze-impact": (v: number): Recipe => ({
		blips: [
			...stone(0, 1, v),
			...crackle(0.05, 9, 0.35, 0.45, 1700, v),
			{
				instrument: growl({ attack: 0.02, decay: 0.4, gain: 0.35, from: 3, time: 0.3 }),
				pitch: 40 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -12,
	}),
	"marble-warrior-cast": (v: number): Recipe => ({
		blips: [
			...stone(0, 0.7, v),
			...stone(0.24, 0.8, v + 1),
			...stone(0.5, 1, v),
			...crackle(0.55, 10, 0.3, 0.5, 1900, v),
			...bronze(0.72, 55 + v, 0.6),
			{ instrument: bell(1, 0.25), pitch: 79 + v, at: 0.74 },
			{ instrument: bell(1, 0.2), pitch: 74 + v, at: 0.8 },
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.28 }],
		loudness: -10,
	}),
	"marble-warrior-flight": (v: number): Recipe => ({
		blips: [{ instrument: thump(0.12, 0.6, 8), pitch: 40 + v }, burst(0, 0.06, 0.4, 900, 900)],
		loudness: -20,
	}),
	"marble-warrior-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.14, 0.9, 14), pitch: 39 + v },
			{ instrument: clang(0.12, 0.3), pitch: 69 + v },
			...crackle(0.02, 5, 0.12, 0.35, 1500, v),
		],
		loudness: -13,
	}),
} as const;
