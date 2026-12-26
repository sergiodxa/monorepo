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
} as const;
