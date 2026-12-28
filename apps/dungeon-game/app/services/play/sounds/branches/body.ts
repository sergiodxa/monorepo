/**
 * The sounds of the spells of the body, each when it leaves the hand, on its way and where it lands: knuckles, a deep
 * breath, a heart that beats fast and the bell of a ring.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { bell, burst, chime, growl, rush, thump } from "../recipe";

/** Knuckles that land: the weight of the arm, and the slap over it. */
function knuckles(at: number, pitch: number, gain: number): Blip[] {
	return [{ instrument: thump(0.1, gain, 14), pitch, at }, burst(at, 0.05, gain * 0.7, 1500, 1800)];
}

/** A heart that beats once. */
function beat(at: number, pitch: number, gain: number): Blip[] {
	return [
		{ instrument: thump(0.09, gain, 7), pitch, at },
		{ instrument: thump(0.13, gain * 0.8, 5), pitch: pitch - 3, at: at + 0.22 },
	];
}

/** The recipes of the spells of the body, each given the number of its variant to shift by. */
export const body = {
	"far-fist-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.16, gain: 0.9, cutoff: 700 + v * 60, opens: 2200 }),
			{ instrument: thump(0.08, 0.6, 16), pitch: 45 + v },
		],
		loudness: -12,
	}),
	"far-fist-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.08, decay: 0.16, gain: 0.5, cutoff: 900 + v * 50, opens: 900 })],
		loudness: -20,
	}),
	"far-fist-impact": (v: number): Recipe => ({
		blips: knuckles(0, 41 + v, 1),
		loudness: -10,
	}),
	"hard-skin-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.22, decay: 0.12, gain: 0.6, cutoff: 500, opens: 900 }),
			...[0.4, 0.52, 0.64].flatMap((at, index) => knuckles(at, 47 + v + index * 3, 0.6)),
			{ instrument: bell(0.5, 0.25), pitch: 67 + v, at: 0.7 },
		],
		effects: [{ type: "reverb", size: 0.3, mix: 0.15 }],
		loudness: -12,
	}),
	"hard-skin-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.2, decay: 0.2, gain: 0.4, cutoff: 420 + v * 30, opens: 300 })],
		loudness: -22,
	}),
	"hard-skin-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.12, 0.9, 9), pitch: 50 + v },
			{ instrument: bell(0.14, 0.3), pitch: 62 + v },
			burst(0, 0.04, 0.4, 900, 700),
		],
		loudness: -13,
	}),
	"frenzy-cast": (v: number): Recipe => ({
		blips: [
			...beat(0, 40 + v, 0.7),
			...beat(0.62, 42 + v, 0.85),
			...beat(1.1, 44 + v, 1),
			{
				instrument: growl({ attack: 0.12, decay: 0.4, gain: 0.45, from: -7 }),
				pitch: 41 + v,
				at: 1.3,
			},
		],
		effects: [{ type: "reverb", size: 0.3, mix: 0.15 }],
		loudness: -10,
	}),
	"frenzy-flight": (v: number): Recipe => ({
		blips: beat(0, 40 + v, 0.5),
		loudness: -20,
	}),
	"frenzy-impact": (v: number): Recipe => ({
		blips: [
			...knuckles(0, 34 + v, 1),
			burst(0.03, 0.3, 0.6, 380, 700),
			rush(0.02, { attack: 0.02, decay: 0.24, gain: 0.4, cutoff: 700, opens: 900 }),
		],
		loudness: -10,
	}),
	"castor-cast": (v: number): Recipe => ({
		blips: [
			...chime([74 + v, 81 + v, 86 + v, 93 + v], 0.16, 0.5, 0.3),
			rush(0.1, { attack: 0.6, decay: 0.3, gain: 0.5, cutoff: 900, opens: 2600 }),
			...knuckles(0.95, 40 + v, 0.8),
			{ instrument: bell(0.9, 0.5), pitch: 79 + v, at: 1.15 },
			{ instrument: bell(0.9, 0.5), pitch: 79 + v, at: 1.35 },
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -10,
	}),
	"castor-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.02, decay: 0.08, gain: 0.5, cutoff: 1300 + v * 80, opens: 900 })],
		loudness: -19,
	}),
	"castor-impact": (v: number): Recipe => ({
		blips: knuckles(0, 45 + v, 0.9),
		loudness: -11.5,
	}),
} as const;
