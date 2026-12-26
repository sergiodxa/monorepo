/**
 * The sounds of the spells of necromancy, each when it leaves the hand, on its way and where it lands. Necromancy is bones over a low voice;
 * the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { chime, clang, cry, rush, thump } from "../recipe";

import { after, rattle } from "./gestures";

/** The recipes of the spells of necromancy, each given the number of its variant to shift by. */
export const necromancy = {
	"skeleton-warrior-cast": (v: number): Recipe => ({
		blips: [
			...rattle(0, 6, v),
			{ instrument: cry({ attack: 0.1, decay: 0.4, gain: 0.3, cutoff: 900 }), pitch: 57 + v },
			{ instrument: clang(0.3, 0.3), pitch: 57 + v, at: 0.4 },
			...after(0.45, chime([64 + v, 67 + v], 0.1, 0.4, 0.22)),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -12,
	}),
	"skeleton-warrior-flight": (v: number): Recipe => ({ blips: rattle(0, 3, v), loudness: -19 }),
	"skeleton-warrior-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.12, gain: 0.8, cutoff: 1800 + v * 120, opens: 2200 }),
			{ instrument: clang(0.1, 0.2), pitch: 80 + v, at: 0.06 },
		],
		loudness: -14,
	}),
	"skeleton-archer-cast": (v: number): Recipe => ({
		blips: [
			...rattle(0, 6, v + 4),
			{
				instrument: cry({ attack: 0.2, decay: 0.14, gain: 0.3, from: -7, time: 0.2 }),
				pitch: 57 + v,
			},
			{ instrument: thump(0.12, 0.6, 9), pitch: 55 + v, at: 0.45 },
			...after(0.5, chime([67 + v, 71 + v], 0.1, 0.4, 0.22)),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -12,
	}),
	"skeleton-archer-flight": (v: number): Recipe => ({
		blips: [
			...rattle(0, 2, v + 4),
			{
				instrument: cry({ attack: 0.3, decay: 0.12, gain: 0.35, from: -7, time: 0.3 }),
				pitch: 55 + v,
			},
		],
		loudness: -19,
	}),
	"skeleton-archer-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.1, 0.7, 10), pitch: 54 + v },
			{
				instrument: cry({ attack: 0.001, decay: 0.14, gain: 0.35, from: 3, time: 0.03 }),
				pitch: 64 + v,
			},
			rush(0.02, { attack: 0.01, decay: 0.1, gain: 0.4, cutoff: 3200 + v * 200, opens: 1400 }),
		],
		loudness: -15,
	}),
	"skeleton-mage-cast": (v: number): Recipe => ({
		blips: [
			...rattle(0, 8, v + 3),
			{ instrument: cry({ attack: 0.4, decay: 0.7, gain: 0.35, cutoff: 700 }), pitch: 50 + v },
			...after(0.6, chime([62 + v, 65 + v, 68 + v], 0.12, 0.7, 0.24)),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -10.5,
	}),
	"skeleton-mage-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: cry({ attack: 0.45, decay: 0.2, gain: 0.35, cutoff: 800 }), pitch: 56 + v },
			...rattle(0, 2, v + 5),
		],
		loudness: -18,
	}),
	"skeleton-mage-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.22, 0.7, 14), pitch: 40 + v },
			rush(0, { attack: 0.02, decay: 0.3, gain: 0.7, cutoff: 1400, opens: -900, resonance: 0.5 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -12.5,
	}),
	"raise-fallen-cast": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 0.8, 16), pitch: 36 + v },
			rush(0, { attack: 0.7, decay: 0.3, gain: 0.45, cutoff: 300, opens: 1500, resonance: 0.5 }),
			{
				instrument: cry({ attack: 0.5, decay: 0.9, gain: 0.4, cutoff: 800, from: -9, time: 0.7 }),
				pitch: 45 + v,
			},
			...rattle(0.5, 5, v + 1),
			{ instrument: thump(0.3, 0.9, 14), pitch: 34 + v, at: 0.75 },
			...after(0.85, chime([57 + v, 60 + v, 63 + v], 0.14, 0.9, 0.24)),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.45 }],
		loudness: -9.5,
	}),
	"raise-fallen-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.16, decay: 0.22, gain: 0.4, cutoff: 700, from: -4, time: 0.2 }),
				pitch: 47 + v,
			},
			rush(0, { attack: 0.14, decay: 0.14, gain: 0.25, cutoff: 500 + v * 40, opens: 700 }),
		],
		loudness: -18,
	}),
	"raise-fallen-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.18, 0.8, 12), pitch: 42 + v },
			rush(0, { attack: 0.01, decay: 0.2, gain: 0.6, cutoff: 900 + v * 80, opens: 1200 }),
			{ instrument: cry({ attack: 0.01, decay: 0.2, gain: 0.25, cutoff: 900 }), pitch: 52 + v },
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.2 }],
		loudness: -13,
	}),
} as const;
