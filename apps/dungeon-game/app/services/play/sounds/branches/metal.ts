/**
 * The sounds of the spells of metal, each when it leaves the hand, on its way and where it lands: a point that whistles,
 * links that rattle, the hum of a magnet and the hooves of a beast of plates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { bell, burst, buzz, clang, crackle, growl, rush, thump } from "../recipe";

/** Links that run one after another, each a little higher or lower than the one before. */
function links(at: number, count: number, gap: number, gain: number, pitch: number): Blip[] {
	return Array.from({ length: count }, (_, index) => ({
		instrument: clang(0.05, gain * (index % 2 === 0 ? 1 : 0.7)),
		pitch: pitch + ((index * 5) % 7),
		at: at + index * gap,
	}));
}

/** A hoof of iron on stone. */
function hoof(at: number, gain: number, pitch: number): Blip[] {
	return [
		{ instrument: thump(0.1, gain, 12), pitch, at },
		{ instrument: clang(0.06, gain * 0.35), pitch: pitch + 26, at },
	];
}

/** The recipes of the spells of metal, each given the number of its variant to shift by. */
export const metal = {
	"nail-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.06, 0.55), pitch: 82 + v },
			rush(0, { attack: 0.005, decay: 0.14, gain: 0.5, cutoff: 2400 + v * 80, opens: 3200 }),
			{ instrument: bell(0.2, 0.2), pitch: 94 + v },
		],
		loudness: -15,
	}),
	"nail-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.03, decay: 0.12, gain: 0.4, cutoff: 3600 + v * 90, opens: -900 })],
		loudness: -23,
	}),
	"nail-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.06, 0.8, 16), pitch: 48 + v },
			{ instrument: clang(0.09, 0.45), pitch: 78 + v * 2 },
			burst(0, 0.05, 0.4, 2400, 1200),
		],
		loudness: -13,
	}),
	"chains-cast": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.26, gain: 0.5, cutoff: 1200, opens: 1800 }),
			...links(0, 9, 0.032, 0.5, 68 + v),
		],
		loudness: -12,
	}),
	"chains-flight": (v: number): Recipe => ({
		blips: links(0, 5, 0.05, 0.4, 63 + v),
		loudness: -20,
	}),
	"chains-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.12, 0.9, 14), pitch: 43 + v },
			{ instrument: clang(0.2, 0.6), pitch: 66 + v },
			...links(0.05, 5, 0.045, 0.35, 60 + v),
		],
		loudness: -11,
	}),
	"magnet-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({
					attack: 0.25,
					decay: 0.7,
					gain: 0.5,
					from: -12,
					time: 0.5,
					cutoff: 700,
				}),
				pitch: 41 + v,
			},
			{ instrument: bell(0.9, 0.3), pitch: 65 + v, at: 0.1 },
			{ instrument: bell(0.9, 0.25), pitch: 72 + v, at: 0.25 },
			...links(0.35, 7, 0.07, 0.25, 74 + v),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -11,
	}),
	"magnet-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: buzz({ attack: 0.1, decay: 0.3, gain: 0.4, from: 3, time: 0.3, cutoff: 600 }),
				pitch: 43 + v,
			},
		],
		loudness: -20,
	}),
	"magnet-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.35, 1, 18), pitch: 34 + v },
			{ instrument: clang(0.35, 0.65), pitch: 57 + v },
			{ instrument: bell(1.1, 0.4), pitch: 69 + v },
			burst(0, 0.16, 0.7, 1200, 2400),
			...crackle(0.05, 7, 0.35, 0.3, 2600, v),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.2 }],
		loudness: -9,
	}),
	"iron-beast-cast": (v: number): Recipe => ({
		blips: [
			...links(0, 8, 0.09, 0.45, 58 + v),
			...hoof(0.75, 0.9, 34 + v),
			{
				instrument: growl({ attack: 0.12, decay: 0.9, gain: 0.7, from: 7, time: 0.6, cutoff: 520 }),
				pitch: 35 + v,
				at: 0.9,
			},
			rush(0.95, { attack: 0.1, decay: 0.5, gain: 0.4, cutoff: 1500, opens: 900 }),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -9,
	}),
	"iron-beast-flight": (v: number): Recipe => ({
		blips: [0, 0.09, 0.24, 0.33].flatMap((at) => hoof(at, 0.7, 36 + v)),
		loudness: -15,
	}),
	"iron-beast-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.35, 1, 22), pitch: 31 + v },
			{ instrument: clang(0.28, 0.5), pitch: 52 + v },
			burst(0, 0.18, 0.8, 700, 1800),
			...links(0.08, 3, 0.07, 0.25, 62 + v),
		],
		loudness: -9,
	}),
} as const;
