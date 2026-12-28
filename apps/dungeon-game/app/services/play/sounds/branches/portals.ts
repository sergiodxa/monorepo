/**
 * The sounds of the spells of portals, each when it leaves the hand, on its way and where it lands. A door opens
 * with a note that climbs and shuts with one that falls, over a rush of air.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { bell, burst, chime, clang, growl, rush, thump } from "../recipe";

import { after } from "./gestures";

/** Notes that slide into one another, up as something opens or down as it shuts. */
function slide(at: number, pitches: ReadonlyArray<number>, gap: number, gain: number): Blip[] {
	return pitches.map((pitch, index) => ({
		instrument: bell(0.12 + index * 0.02, gain),
		pitch,
		at: at + index * gap,
	}));
}

/** A flutter of wings: short breaths of air, each softer than the last. */
function flutter(at: number, beats: number, gain: number): Blip[] {
	return Array.from({ length: beats }, (_, index) =>
		burst(at + index * 0.055, 0.045, gain * (1 - index * 0.12), 1500 + index * 180, 900),
	);
}

/** The recipes of the spells of portals, each given the number of its variant to shift by. */
export const portals = {
	"blink-cast": (v: number): Recipe => ({
		blips: [
			...slide(0, [64 + v, 71 + v, 78 + v, 86 + v], 0.022, 0.4),
			rush(0, { attack: 0.01, decay: 0.16, gain: 0.55, cutoff: 1100, opens: 3200 }),
		],
		loudness: -13.5,
	}),
	"blink-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.02, decay: 0.14, gain: 0.3, cutoff: 3000 + v * 60, opens: -1600 })],
		loudness: -26,
	}),
	"blink-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.035, 0.7, 3400, 1500),
			{ instrument: thump(0.09, 0.8, 11), pitch: 50 + v },
			...slide(0.02, [81 + v, 74 + v], 0.03, 0.3),
		],
		loudness: -12.5,
	}),
	"swap-cast": (v: number): Recipe => ({
		blips: [
			...slide(0, [62 + v, 69 + v, 76 + v], 0.045, 0.45),
			...slide(0.05, [79 + v, 72 + v, 65 + v], 0.045, 0.35),
			rush(0, { attack: 0.06, decay: 0.2, gain: 0.45, cutoff: 900, opens: 2000 }),
		],
		loudness: -13,
	}),
	"swap-flight": (v: number): Recipe => ({
		blips: slide(0, [70 + v, 74 + v], 0.12, 0.15),
		loudness: -26,
	}),
	"swap-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.16, 0.85, 12), pitch: 43 + v },
			...slide(0.02, [83 + v, 76 + v, 71 + v, 64 + v], 0.035, 0.4),
			burst(0, 0.08, 0.5, 1900, 1400),
		],
		loudness: -11.5,
	}),
	"two-doors-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.6, gain: 0.3, from: -7, time: 0.35 }),
				pitch: 45 + v,
			},
			...slide(0, [57 + v, 64 + v, 69 + v, 76 + v], 0.06, 0.45),
			...slide(0.3, [61 + v, 68 + v, 73 + v, 80 + v], 0.06, 0.45),
			...after(0.55, chime([85 + v, 88 + v], 0.09, 0.8, 0.2)),
			rush(0, { attack: 0.3, decay: 0.35, gain: 0.35, cutoff: 600, opens: 2400 }),
		],
		effects: [{ type: "reverb", size: 0.75, mix: 0.34 }],
		loudness: -10.5,
	}),
	"two-doors-flight": (v: number): Recipe => ({
		blips: [
			...slide(0, [57 + v, 64 + v], 0.2, 0.16),
			rush(0, { attack: 0.2, decay: 0.3, gain: 0.2, cutoff: 700, opens: 500 }),
		],
		loudness: -24,
	}),
	"two-doors-impact": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.5, cutoff: 800, opens: 2600 }),
			...slide(0, [60 + v, 72 + v, 79 + v], 0.035, 0.5),
			{ instrument: thump(0.12, 0.6, 10), pitch: 46 + v },
		],
		loudness: -12,
	}),
	"winged-messenger-cast": (v: number): Recipe => ({
		blips: [
			...slide(0, [60 + v, 67 + v, 72 + v, 76 + v, 79 + v, 84 + v], 0.07, 0.42),
			...flutter(0.35, 6, 0.4),
			...after(0.6, chime([84 + v, 91 + v], 0.1, 0.9, 0.24)),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -9.5,
	}),
	"winged-messenger-flight": (v: number): Recipe => ({
		blips: [...flutter(0, 3, 0.45), ...slide(0, [79 + v, 86 + v], 0.04, 0.2)],
		loudness: -18,
	}),
	"winged-messenger-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.08, 0.7, 11), pitch: 52 + v },
			{ instrument: clang(0.06, 0.25), pitch: 84 + v },
			burst(0, 0.04, 0.6, 3600, 1300),
		],
		loudness: -12,
	}),
} as const;
