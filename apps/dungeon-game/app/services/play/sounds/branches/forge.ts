/**
 * The sounds of the spells of the forge, each when it leaves the hand, on its way and where it lands. The forge
 * is a hammer on an anvil, and the ring that stays in the metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { bell, burst, clang, crackle, growl, rush, thump } from "../recipe";

/** A hammer that lands on hot metal, with the ring it leaves. */
function anvil(at: number, pitch: number, gain: number): Blip[] {
	return [
		{ instrument: thump(0.07, gain * 0.7, 10), pitch: 40, at },
		{ instrument: clang(0.16, gain * 0.5), pitch, at },
		{ instrument: bell(0.5, gain * 0.3), pitch: pitch + 12, at },
	];
}

/** The recipes of the spells of the forge, each given the number of its variant to shift by. */
export const forge = {
	"enchanted-edge-cast": (v: number): Recipe => ({
		blips: [
			...anvil(0, 67 + v, 0.8),
			rush(0.08, { attack: 0.05, decay: 0.45, gain: 0.5, cutoff: 900, opens: 3800 }),
			{ instrument: bell(0.7, 0.35), pitch: 86 + v, at: 0.16 },
			...crackle(0.1, 6, 0.4, 0.3, 2400, v),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -12,
	}),
	"enchanted-edge-flight": (v: number): Recipe => ({
		blips: [...crackle(0, 6, 0.5, 0.3, 2600, v), { instrument: bell(0.4, 0.2), pitch: 79 + v }],
		loudness: -21,
	}),
	"enchanted-edge-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.1, 0.4), pitch: 76 + v },
			burst(0, 0.08, 0.5, 2600, 1800),
			...crackle(0.02, 5, 0.2, 0.35, 2600, v),
		],
		loudness: -13,
	}),
	"floating-shield-cast": (v: number): Recipe => ({
		blips: [
			...anvil(0, 60 + v, 0.7),
			rush(0.05, { attack: 0.2, decay: 0.3, gain: 0.45, cutoff: 500, opens: 1500 }),
			{ instrument: bell(0.8, 0.35), pitch: 72 + v, at: 0.2 },
			{ instrument: bell(0.8, 0.3), pitch: 79 + v, at: 0.34 },
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -12,
	}),
	"floating-shield-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.15, decay: 0.25, gain: 0.4, cutoff: 600 + v * 40, opens: 700 })],
		loudness: -22,
	}),
	"floating-shield-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.16, 0.9, 12), pitch: 42 + v },
			{ instrument: clang(0.24, 0.55), pitch: 62 + v },
			{ instrument: bell(0.9, 0.35), pitch: 74 + v },
		],
		loudness: -10,
	}),
	"sword-rain-cast": (v: number): Recipe => ({
		blips: [
			...[79, 83, 86, 91].map((pitch, index) => ({
				instrument: clang(0.12, 0.3),
				pitch: pitch + v,
				at: index * 0.12,
			})),
			rush(0, { attack: 0.5, decay: 0.4, gain: 0.6, cutoff: 1800, opens: 3000 }),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11,
	}),
	"sword-rain-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.14, decay: 0.08, gain: 0.5, cutoff: 2800 - v * 120, opens: 1600 })],
		loudness: -19,
	}),
	"sword-rain-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.09, 0.7, 14), pitch: 44 + v },
			{ instrument: clang(0.18, 0.4), pitch: 74 + v * 2 },
			burst(0, 0.06, 0.5, 1800, 1600),
		],
		loudness: -13.5,
	}),
	"living-armor-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.3, decay: 0.7, gain: 0.45, from: -5, time: 0.4 }),
				pitch: 33 + v,
			},
			...anvil(0.1, 57 + v, 0.6),
			...anvil(0.45, 60 + v, 0.7),
			...anvil(0.8, 64 + v, 0.85),
			...anvil(1.15, 69 + v, 1),
			...crackle(0.2, 9, 1.1, 0.3, 2000, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -9,
	}),
	"living-armor-flight": (v: number): Recipe => ({
		blips: [0, 0.18, 0.4].map((at, index) => ({
			instrument: clang(0.08, 0.3 - index * 0.05),
			pitch: 58 + v + index * 4,
			at,
		})),
		loudness: -18,
	}),
	"living-armor-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 20), pitch: 32 + v },
			{ instrument: clang(0.3, 0.45), pitch: 55 + v },
			burst(0, 0.2, 0.7, 600, 1600),
		],
		loudness: -9,
	}),
} as const;
