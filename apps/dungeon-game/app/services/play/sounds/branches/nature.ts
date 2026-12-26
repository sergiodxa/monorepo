/**
 * The sounds of the spells of nature, each when it leaves the hand, as its animal warns or takes an order,
 * and as it strikes. Nature is a wooden flute over leaves, and then the voice of whoever comes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { chime, cry, growl, rush } from "../recipe";

import { after } from "./gestures";

/** Leaves in the wind, and three notes of a flute that calls. */
function calls(pitches: number[]): Blip[] {
	return [
		rush(0, { attack: 0.18, decay: 0.4, gain: 0.4, cutoff: 2600, opens: 1800 }),
		...chime(pitches, 0.14, 0.4, 0.28),
	];
}

/** The recipes of the spells of nature, each given the number of its variant to shift by. */
export const nature = {
	"wolf-cast": (v: number): Recipe => ({
		blips: [
			...calls([69 + v, 73 + v, 76 + v]),
			...after(0.5, [
				{
					instrument: cry({ attack: 0.18, decay: 0.75, gain: 0.45, from: -9, time: 0.18 }),
					pitch: 64 + v,
				},
				{
					instrument: cry({ attack: 0.24, decay: 0.7, gain: 0.2, from: -9, time: 0.2 }),
					pitch: 71 + v,
				},
			]),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -12,
	}),
	"wolf-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.004, decay: 0.1, gain: 0.5, from: 7, time: 0.05 }),
				pitch: 58 + v,
			},
			{
				instrument: cry({ attack: 0.004, decay: 0.12, gain: 0.5, from: 8, time: 0.05 }),
				pitch: 60 + v,
				at: 0.26,
			},
		],
		loudness: -18,
	}),
	"wolf-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.12, gain: 0.7, cutoff: 1500 + v * 90, opens: 1600 }),
			{
				instrument: growl({
					attack: 0.03,
					decay: 0.16,
					gain: 0.5,
					cutoff: 700,
					from: 4,
					time: 0.08,
				}),
				pitch: 46 + v,
			},
		],
		loudness: -14,
	}),
	"hawk-cast": (v: number): Recipe => ({
		blips: [
			...calls([76 + v, 81 + v, 78 + v]),
			...after(0.45, [
				{
					instrument: cry({ attack: 0.02, decay: 0.55, gain: 0.34, from: 6, time: 0.4 }),
					pitch: 88 + v,
				},
				{
					instrument: cry({ attack: 0.02, decay: 0.5, gain: 0.14, from: 6, time: 0.4 }),
					pitch: 95 + v,
				},
			]),
		],
		effects: [{ type: "reverb", size: 0.75, mix: 0.3 }],
		loudness: -13,
	}),
	"hawk-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.01, decay: 0.3, gain: 0.4, from: 5, time: 0.2 }),
				pitch: 90 + v,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.2 }],
		loudness: -19,
	}),
	"hawk-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.8, cutoff: 3400 + v * 120, opens: -2200 }),
			rush(0.4, { attack: 0.004, decay: 0.08, gain: 0.5, cutoff: 1400, opens: 800 }),
		],
		loudness: -15,
	}),
	"bear-cast": (v: number): Recipe => ({
		blips: [
			...calls([57 + v, 61 + v, 64 + v]),
			...after(0.5, [
				{
					instrument: growl({
						attack: 0.12,
						decay: 0.9,
						gain: 0.7,
						cutoff: 520,
						from: 5,
						time: 0.5,
					}),
					pitch: 34 + v,
				},
				{
					instrument: growl({
						attack: 0.16,
						decay: 0.8,
						gain: 0.35,
						cutoff: 760,
						from: 5,
						time: 0.5,
					}),
					pitch: 41 + v,
				},
			]),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.25 }],
		loudness: -10,
	}),
	"bear-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.4,
					gain: 0.6,
					cutoff: 480,
					from: 4,
					time: 0.25,
				}),
				pitch: 36 + v,
			},
		],
		loudness: -17,
	}),
	"bear-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.12, gain: 0.5, cutoff: 900 + v * 60, opens: 900 }),
			{
				instrument: growl({
					attack: 0.01,
					decay: 0.3,
					gain: 0.7,
					cutoff: 620,
					from: 7,
					time: 0.12,
				}),
				pitch: 38 + v,
			},
		],
		loudness: -13,
	}),
	"white-stag-cast": (v: number): Recipe => ({
		blips: [
			...calls([64 + v, 71 + v, 76 + v, 83 + v]),
			...chime([88 + v, 92 + v, 95 + v], 0.4, 0.9, 0.18),
			...after(0.6, [
				{
					instrument: cry({ attack: 0.14, decay: 0.8, gain: 0.32, from: -5, time: 0.35 }),
					pitch: 59 + v,
				},
			]),
		],
		effects: [{ type: "reverb", size: 0.85, mix: 0.38 }],
		loudness: -11,
	}),
	"white-stag-flight": (v: number): Recipe => ({
		blips: chime([83 + v, 88 + v], 0, 0.4, 0.3),
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -18,
	}),
	"white-stag-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.14, gain: 0.7, cutoff: 2000 + v * 90, opens: 1400 }),
			...chime([76 + v], 0.05, 0.2, 0.2),
		],
		loudness: -15,
	}),
	"nature-falls": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.5, gain: 0.6, cutoff: 3000 - v * 120, opens: -1600 }),
			...chime([76 + v, 72 + v, 69 + v], 0.12, 0.4, 0.22),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -15,
	}),
} as const;
