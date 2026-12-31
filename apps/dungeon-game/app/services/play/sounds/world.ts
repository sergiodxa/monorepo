/**
 * What the rooms and the journey do: chests, loot, traps, doors and good news. Loot climbs one more
 * note with each rarity, so what fell is known before looking at it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BRASS, CELESTA, HORN } from "../music/instruments";

import type { Recipe } from "./recipe";

import { burst, chime, clang, crackle, growl, noise, rush, thump } from "./recipe";

/** What loot plays, from its first note up; a rarer one goes further. */
const LOOT = [67, 74, 79, 83, 86, 91, 98] as const;

/** Loot of a rank: more notes, closer together and in a larger room as it grows. */
function loot(rank: number): (v: number) => Recipe {
	return (v) => ({
		blips: [
			burst(0, 0.03, 0.2, 1200),
			...chime(
				LOOT.slice(0, rank + 1).map((pitch) => pitch + v),
				0.2 - rank * 0.015,
				0.18 + rank * 0.12,
				0.35,
			),
		],
		effects: [{ type: "reverb", size: 0.3 + rank * 0.12, mix: 0.12 + rank * 0.06 }],
		loudness: -18 + rank * 1.2,
	});
}

/** The recipes of the world, each given the number of its variant to shift by. */
export const world = {
	chest: (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.05, 0.4), pitch: 66 + v },
			...[0.14, 0.24, 0.32, 0.42].map((at, index) =>
				rush(at, {
					attack: 0.02,
					decay: 0.07,
					gain: 0.6,
					cutoff: 380 + index * 110 + v * 30,
					resonance: 0.8,
				}),
			),
			{ instrument: thump(0.16, 0.6, 7), pitch: 40 + v, at: 0.56 },
			...chime([74 + v, 79 + v, 83 + v], 0.12, 0.4, 0.22).map((blip) => ({
				...blip,
				at: blip.at! + 0.62,
			})),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -14,
	}),
	"loot-common": loot(0),
	"loot-uncommon": loot(1),
	"loot-rare": loot(2),
	"loot-epic": loot(3),
	"loot-legendary": loot(4),
	"loot-mythic": loot(5),
	"named-fell": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 0.9, 12), pitch: 33 + v },
			{ instrument: clang(0.18, 0.3), pitch: 62 + v, at: 0.03 },
			...chime([62 + v, 69 + v, 74 + v, 78 + v], 0.13, 0.6, 0.32).map((blip) => ({
				...blip,
				at: blip.at! + 0.16,
			})),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -13,
	}),
	equip: (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.08, gain: 0.5, cutoff: 900 + v * 90, opens: 700 }),
			{ instrument: clang(0.06, 0.3), pitch: 72 + v, at: 0.16 },
			{ instrument: clang(0.1, 0.35), pitch: 77 + v, at: 0.28 },
			{ instrument: thump(0.07, 0.4, 6), pitch: 45 + v, at: 0.28 },
		],
		loudness: -16,
	}),
	"skunk-puff": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.02, decay: 0.3, gain: 0.7, cutoff: 520, from: 5, time: 0.3 }),
				pitch: 41 + v,
			},
			{
				instrument: growl({
					attack: 0.01,
					decay: 0.12,
					gain: 0.5,
					cutoff: 640,
					from: -4,
					time: 0.1,
				}),
				pitch: 46 + v,
				at: 0.3,
			},
			rush(0.05, { attack: 0.06, decay: 0.5, gain: 0.45, cutoff: 1100, opens: 900 }),
		],
		loudness: -16,
	}),
	spikes: (v: number): Recipe => ({
		blips: [
			burst(0, 0.03, 0.6, 1500),
			rush(0.03, {
				attack: 0.01,
				decay: 0.08,
				gain: 0.7,
				cutoff: 3400,
				opens: 2400,
				resonance: 0.6,
			}),
			...[0, 0.04, 0.08].map((shift) => ({
				instrument: clang(0.16, 0.35),
				pitch: 79 + v + shift * 60,
				at: 0.05 + shift,
			})),
		],
		loudness: -13,
	}),
	"pillar-break": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 18), pitch: 31 + v },
			burst(0, 0.3, 1, 800, 2200),
			...[0.3, 0.46, 0.66, 0.8, 1.02, 1.3].flatMap((at, index) => [
				burst(at, 0.14 - index * 0.012, 0.7 - index * 0.09, 700 - index * 60),
				{ instrument: thump(0.12, 0.6 - index * 0.08, 6), pitch: 36 + v + ((index * 5) % 7), at },
			]),
			...crackle(0.3, 10, 1.4, 0.25, 1300, v),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.25 }],
		loudness: -10.5,
	}),
	"door-seal": (v: number): Recipe => ({
		blips: [
			burst(0, 0.3, 0.6, 260 + v * 20, 200),
			{ instrument: thump(0.45, 1, 13), pitch: 30 + v, at: 0.5 },
			burst(0.5, 0.2, 0.9, 700, 900),
			{ instrument: clang(0.5, 0.35), pitch: 50 + v, at: 0.52 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -11,
	}),
	"door-unseal": (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.2, 0.4), pitch: 57 + v },
			{
				instrument: noise(0.2, 0.4, 0.7, { type: "lowpass", cutoff: 300 + v * 30, envelope: 300 }),
				pitch: 60,
				at: 0.2,
			},
			...chime([62 + v, 69 + v, 74 + v], 0.16, 0.5, 0.25).map((blip) => ({
				...blip,
				at: blip.at! + 0.7,
			})),
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -13,
	}),
	/** The floor answering: the ground gives twice, and something very large stands up far below it. */
	"horde-rises": (v: number): Recipe => ({
		blips: [
			burst(0, 1.1, 0.9, 170 + v * 12, 220),
			...[0, 0.36, 0.72, 1.08, 1.32, 1.56, 1.74].map((at, index) => ({
				instrument: thump(0.16, 0.5 + index * 0.08, 8),
				pitch: 34 + v + (index % 2) * 3,
				at,
			})),
			...crackle(0.2, 14, 1.8, 0.2, 1100, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -11,
	}),
	"horde-digs": (v: number): Recipe => ({
		blips: [
			burst(0, 0.12, 0.6, 520 + v * 40, 300),
			{ instrument: thump(0.12, 0.6, 7), pitch: 38 + v, at: 0.04 },
			...crackle(0.05, 6, 0.5, 0.25, 1500, v),
		],
		loudness: -19,
	}),
	tremor: (v: number): Recipe => ({
		blips: [
			burst(0, 1.6, 1, 170 + v * 15, 160),
			burst(0.5, 1.2, 0.7, 320, 200),
			...[0, 0.5, 1.1].map((at, index) => ({
				instrument: thump(0.8, 1 - index * 0.15, 12),
				pitch: 26 + v,
				at,
			})),
			...[26, 33, 27].map((pitch, index) => ({
				instrument: HORN,
				pitch: pitch + v,
				at: 0.7,
				length: 1.6,
				gain: 0.5 - index * 0.1,
			})),
			...crackle(0.3, 9, 1.4, 0.25, 700, v),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -9.5,
	}),
	poison: (v: number): Recipe => ({
		blips: [0, 0.14, 0.23, 0.38].map((at, index) => ({
			instrument: {
				oscillators: [{ waveform: "sine" as const }, { waveform: "triangle" as const, gain: 0.4 }],
				envelope: { attack: 0.01, decay: 0.09, sustain: 0, release: 0.03 },
				sweep: { from: -9, time: 0.05 },
				gain: 0.6,
			},
			pitch: 58 + v + [0, 5, -2, 3][index]!,
			at,
		})),
		loudness: -18,
	}),
	/** Clothes that catch fire: a breath of flame, and sparks. */
	burn: (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.24, gain: 0.8, cutoff: 520 + v * 60, opens: 1500 }),
			...crackle(0.12, 7, 0.6, 0.45, 2300, v),
		],
		loudness: -17,
	}),
	/** Legs that grow heavy, by ice or by a web: a tone that sinks under a thin shiver. */
	slow: (v: number): Recipe => ({
		blips: [
			{
				instrument: {
					oscillators: [{ waveform: "triangle" }, { waveform: "sine", gain: 0.5, octave: -1 }],
					envelope: { attack: 0.02, decay: 0.32, sustain: 0, release: 0.03 },
					sweep: { from: 10, time: 0.16 },
					gain: 0.6,
				},
				pitch: 47 + v,
			},
			...chime([91 + v, 90 + v, 86 + v], 0.1, 0.16, 0.16),
		],
		loudness: -18,
	}),
	/** A weapon laid down by someone who has had enough: metal on stone, a knee, and two notes of peace. */
	yield: (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.35, 0.4), pitch: 62 + v },
			{ instrument: clang(0.2, 0.25), pitch: 64 + v, at: 0.22 },
			{ instrument: thump(0.22, 0.7, 7), pitch: 36 + v, at: 0.6 },
			...chime([69 + v, 62 + v], 0.5, 0.9, 0.35).map((blip) => ({ ...blip, at: blip.at! + 1 })),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -14,
	}),
	"step-water": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.008, decay: 0.09, gain: 0.7, cutoff: 700 + v * 110, opens: 900 }),
			rush(0.08, {
				attack: 0.015,
				decay: 0.07,
				gain: 0.35,
				cutoff: 1900 + v * 150,
				resonance: 0.6,
			}),
		],
		loudness: -25,
	}),
	letter: (v: number): Recipe => ({
		blips: [
			...[0, 0.07, 0.15].map((at, index) =>
				rush(at, {
					attack: 0.012,
					decay: 0.05,
					gain: 0.5 - index * 0.1,
					cutoff: 3600 + index * 500 + v * 150,
				}),
			),
			...chime([79 + v, 84 + v], 0.16, 0.35, 0.35).map((blip) => ({
				...blip,
				at: blip.at! + 0.24,
			})),
		],
		loudness: -17,
	}),
	commission: (v: number): Recipe => ({
		blips: [
			{ instrument: clang(0.16, 0.35), pitch: 74 + v },
			{ instrument: clang(0.16, 0.35), pitch: 74 + v, at: 0.24 },
			...chime(
				[67, 71, 74, 79].map((pitch) => pitch + v),
				0.14,
				0.5,
				0.35,
			).map((blip) => ({
				...blip,
				at: blip.at! + 0.5,
			})),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -14,
	}),
	/** The door at the end: locks that give one by one, stone that moves, and the note behind it. */
	"great-door": (v: number): Recipe => ({
		blips: [
			...[0, 0.6, 1.2].flatMap((at, index) => [
				{ instrument: clang(0.5, 0.4 + index * 0.08), pitch: 45 + v + index * 5, at },
				{ instrument: thump(0.3, 0.7, 10), pitch: 31 + v, at },
			]),
			{
				instrument: noise(0.8, 1.6, 0.9, { type: "lowpass", cutoff: 200, envelope: 320 }),
				pitch: 60,
				at: 1.9,
			},
			...crackle(2.2, 12, 3.4, 0.25, 900, v),
			{ instrument: thump(0.9, 1, 12), pitch: 27 + v, at: 5.9 },
			burst(5.9, 0.5, 0.8, 500, 900),
			...[38, 45, 50, 57].map((pitch) => ({
				instrument: {
					...HORN,
					envelope: { attack: 1.4, decay: 1.6, sustain: 0, release: 0.1 },
					gain: 0.22,
				},
				pitch: pitch + v,
				at: 2.6,
			})),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -11,
	}),
	/** A level gained: the title's call in one breath, in the same key every time. */
	"level-up": (v: number): Recipe => ({
		blips: [
			...(
				[
					[62, 0, 0.4],
					[64, 0.45, 0.4],
					[69, 0.9, 0.85],
					[67, 1.8, 0.4],
					[69, 2.25, 0.4],
					[71, 2.7, 0.4],
					[73, 3.15, 0.4],
					[74, 3.6, 2.4],
				] as const
			).flatMap(([pitch, at, length]) => [
				{ instrument: BRASS, pitch: pitch + 12, at, length, gain: 0.4 },
				{ instrument: HORN, pitch, at, length, gain: 0.32 },
			]),
			...[50, 57, 66].map((pitch) => ({
				instrument: HORN,
				pitch,
				at: 3.6,
				length: 2.4,
				gain: 0.14,
			})),
			...[86, 90, 93, 98].map((pitch, index) => ({
				instrument: CELESTA,
				pitch,
				at: 3.6 + index * (0.2 + v * 0.02),
				length: 2,
				gain: 0.2,
			})),
			...[0, 1.8, 3.6].map((at) => ({ instrument: thump(0.35, 0.5, 9), pitch: 38, at })),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.25 }],
		loudness: -13,
	}),
	/** The light that takes a spirit away: air, a low chord as it comes down, and bells that go up with it. */
	farewell: (v: number): Recipe => ({
		blips: [
			rush(0.7, { attack: 0.8, decay: 1.4, cutoff: 900, gain: 0.07, opens: 1 }),
			...[50, 57, 62].map((pitch) => ({
				instrument: HORN,
				pitch,
				at: 1,
				length: 2.4,
				gain: 0.12,
			})),
			...[69, 74, 78, 81, 86, 90].map((pitch, index) => ({
				instrument: CELESTA,
				pitch,
				at: 1.7 + index * (0.38 + v * 0.015),
				length: 1.2,
				gain: 0.26 - index * 0.025,
			})),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -19,
	}),
};
