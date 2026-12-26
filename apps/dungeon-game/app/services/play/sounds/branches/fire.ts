/**
 * The sounds of the spells of fire, each when it leaves the hand, on its way and where it lands. Fire is breath;
 * the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, chime, crackle, cry, growl, rush, thump } from "../recipe";

import { after } from "./gestures";

/** The recipes of the spells of fire, each given the number of its variant to shift by. */
export const fire = {
	"fireball-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.2, gain: 0.9, cutoff: 500 + v * 60, opens: 1900 }),
			{ instrument: thump(0.16, 0.4, 7), pitch: 45 + v },
			...crackle(0.1, 4, 0.4, 0.25, 2400, v),
		],
		loudness: -12,
	}),
	"fireball-flight": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.12,
				decay: 0.4,
				gain: 0.7,
				cutoff: 380 + v * 40,
				opens: 500,
				resonance: 0.3,
			}),
			...crackle(0, 6, 0.9, 0.2, 1800, v),
		],
		loudness: -19,
	}),
	"fireball-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.24, 0.9, 15), pitch: 38 + v },
			burst(0, 0.26, 0.9, 500, 3200),
			...crackle(0.2, 5, 0.5, 0.3, 2200, v),
		],
		loudness: -10,
	}),
	"wall-of-flames-cast": (v: number): Recipe => ({
		blips: [
			...[0, 0.16, 0.32, 0.48].map((at, index) =>
				rush(at, {
					attack: 0.05,
					decay: 0.26,
					gain: 0.6 + index * 0.1,
					cutoff: 420 + index * 90 + v * 40,
					opens: 1700,
				}),
			),
			{
				instrument: growl({ attack: 0.2, decay: 0.4, gain: 0.25, from: -5, time: 0.25 }),
				pitch: 36 + v,
			},
		],
		loudness: -11,
	}),
	"wall-of-flames-flight": (v: number): Recipe => ({
		blips: [
			rush(0, {
				attack: 0.35,
				decay: 0.8,
				gain: 0.7,
				cutoff: 320 + v * 40,
				opens: 420,
				resonance: 0.3,
			}),
			...crackle(0, 12, 2, 0.24, 1700, v),
		],
		loudness: -19,
	}),
	"wall-of-flames-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.24, gain: 1, cutoff: 700 + v * 80, opens: 2600 }),
			...crackle(0, 9, 0.6, 0.4, 2600, v),
		],
		loudness: -11,
	}),
	"meteor-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.7, gain: 0.5, from: -12, time: 0.4 }),
				pitch: 38 + v,
			},
			rush(0, { attack: 0.35, decay: 0.45, gain: 0.7, cutoff: 400, opens: 2600 }),
			...after(0.5, chime([62 + v, 69 + v, 74 + v], 0.1, 0.5, 0.25)),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -10,
	}),
	"meteor-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.5, decay: 0.35, gain: 0.3, from: 14, time: 0.6 }),
				pitch: 55 + v,
			},
			rush(0, { attack: 0.6, decay: 0.3, gain: 0.9, cutoff: 300, opens: 1900 }),
		],
		loudness: -14,
	}),
	"meteor-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.8, 1, 24), pitch: 28 + v },
			burst(0, 0.7, 1, 380, 3000),
			burst(0.08, 0.3, 0.7, 900, 2400),
			...crackle(0.4, 10, 1.4, 0.3, 1500, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -7.5,
	}),
	"fire-elemental-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.4, decay: 0.6, gain: 0.8, cutoff: 260 + v * 40, opens: 2800 }),
			{
				instrument: growl({ attack: 0.35, decay: 0.7, gain: 0.45, from: -9, time: 0.45 }),
				pitch: 40 + v,
			},
			...crackle(0.2, 12, 1.4, 0.35, 2200, v),
			...after(0.9, chime([57 + v, 64 + v, 69 + v], 0.09, 0.5, 0.2)),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -9.5,
	}),
	"fire-elemental-flight": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.18, decay: 0.3, gain: 0.7, cutoff: 420 + v * 40, opens: 900 }),
			...crackle(0, 6, 0.6, 0.3, 2000, v),
		],
		loudness: -17,
	}),
	"fire-elemental-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 0.8, 14), pitch: 36 + v },
			rush(0, { attack: 0.01, decay: 0.3, gain: 0.9, cutoff: 600 + v * 60, opens: 2400 }),
			...crackle(0.1, 6, 0.5, 0.35, 2300, v),
		],
		loudness: -10,
	}),
} as const;
