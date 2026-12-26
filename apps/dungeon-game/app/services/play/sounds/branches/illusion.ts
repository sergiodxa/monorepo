/**
 * The sounds of the spells of illusion, each when it leaves the hand, on its way and where it lands. Illusion is
 * glass and breath: bells that bend out of tune, over air that turns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { chime, clang, cry, growl, rush, thump } from "../recipe";

import { after } from "./gestures";

/** Two bells a hair apart, as something and its reflection. */
function mirrored(pitches: number[], gap: number, gain: number): Blip[] {
	return [
		...chime(pitches, gap, 0.35, gain),
		...after(
			gap * 0.6,
			chime(
				pitches.map((pitch) => pitch + 0.4),
				gap,
				0.45,
				gain * 0.7,
			),
		),
	];
}

/** A voice that slides to where it is going, as a turn of the head. */
function sliding(pitch: number, from: number, at = 0): Blip {
	return {
		instrument: cry({ attack: 0.08, decay: 0.3, gain: 0.3, from, time: 0.25, cutoff: 1600 }),
		pitch,
		at,
	};
}

/** The recipes of the spells of illusion, each given the number of its variant to shift by. */
export const illusion = {
	"decoy-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.2, gain: 0.5, cutoff: 1200, opens: 2600 }),
			...after(0.1, mirrored([76 + v, 81 + v], 0.08, 0.3)),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.25 }],
		loudness: -13,
	}),
	"decoy-flight": (v: number): Recipe => ({
		blips: mirrored([79 + v], 0.08, 0.3),
		loudness: -20,
	}),
	"decoy-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.01, decay: 0.22, gain: 0.7, cutoff: 2600, opens: -1600 }),
			{ instrument: clang(0.14, 0.25), pitch: 82 + v },
			...after(0.04, mirrored([84 + v, 78 + v], 0.06, 0.25)),
		],
		loudness: -13,
	}),
	"invisibility-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.3, decay: 0.3, gain: 0.6, cutoff: 700, opens: 3400, resonance: 0.5 }),
			sliding(74 + v, -9),
			...after(0.28, mirrored([79 + v, 83 + v, 86 + v], 0.07, 0.24)),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.35 }],
		loudness: -13,
	}),
	"invisibility-flight": (v: number): Recipe => ({
		blips: [sliding(76 + v, 5)],
		loudness: -20,
	}),
	"invisibility-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.25, gain: 0.5, cutoff: 3600, opens: -2600 }),
			...mirrored([86 + v, 79 + v], 0.06, 0.24),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.25 }],
		loudness: -15,
	}),
	"confusion-cast": (v: number): Recipe => ({
		blips: [
			...[0, 0.16, 0.32, 0.48].map((at, index) =>
				sliding(67 + v + (index % 2) * 6, index % 2 === 0 ? -8 : 8, at),
			),
			rush(0, { attack: 0.35, decay: 0.4, gain: 0.5, cutoff: 500, opens: 2000, resonance: 0.6 }),
			...after(0.3, mirrored([74 + v, 80 + v, 75 + v, 81 + v], 0.09, 0.22)),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -11,
	}),
	"confusion-flight": (v: number): Recipe => ({
		blips: [sliding(70 + v, 7), sliding(73 + v, -7, 0.14)],
		loudness: -19,
	}),
	"confusion-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.6, 10), pitch: 48 + v },
			sliding(72 + v, 10, 0.02),
			sliding(66 + v, -10, 0.16),
			...after(0.05, mirrored([78 + v, 84 + v], 0.1, 0.2)),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -13,
	}),
	"double-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.5, gain: 0.3, from: -7, time: 0.4 }),
				pitch: 41 + v,
			},
			...mirrored([62 + v, 69 + v, 74 + v, 81 + v], 0.14, 0.28),
			{ instrument: clang(0.3, 0.25), pitch: 74 + v, at: 0.62 },
			...after(0.66, mirrored([81 + v, 86 + v], 0.08, 0.26)),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -10,
	}),
	"double-flight": (v: number): Recipe => ({
		blips: mirrored([74 + v, 79 + v], 0.07, 0.3),
		loudness: -19,
	}),
	"double-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.12, gain: 0.8, cutoff: 2000 + v * 120, opens: 2400 }),
			{ instrument: clang(0.12, 0.2), pitch: 81 + v, at: 0.05 },
		],
		loudness: -14,
	}),
} as const;
