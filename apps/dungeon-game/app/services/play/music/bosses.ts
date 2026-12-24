/**
 * The music of those who guard the way down. The bosses' comes in three layers of the same length, one
 * more for each phase, so it grows without starting over. Whoever went before has the town's own
 * melody, gone minor, because they walked those streets too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Score } from "@sdxc/synth";

import type { Step } from "./notation";

import {
	BASS,
	BRASS,
	CELESTA,
	CHOIR,
	DRONE,
	DRUM,
	GLASS,
	HARP,
	HORN,
	SHAKER,
	SNARE,
	STRINGS,
} from "./instruments";
import { above, beat, figure, harmony, hold, line, shifted, stretch } from "./notation";
import { TOWN_MELODY } from "./places";

/** The chords every phase of a boss shares. */
const BOSS_CHORDS = `
	Gm:8 | Eb:4 | Cm:4 | Gm:8 | Eb:4 | D:4 |
	Eb:4 | F:4 | Gm:4 | Bb:4 | Cm:4 | Gm:4 | D:8 |
	Gm:8 | Eb:8 | Cm:8 | D:8`;

/** What the boss's horns call from the first phase to the last. */
const BOSS_CALL = `
	G4:1.5 A4:.5 D5:2 | C5:.5 Bb4:.5 A4:.5 Bb4:.5 G4:2 | Bb4:1.5 G4:.5 Eb4:2 | C5:1 Eb5:1 G4:2 |
	G4:1.5 A4:.5 D5:2 | F5:.5 Eb5:.5 D5:1 Bb4:2 | G4:1 Bb4:1 Eb5:2 | D5:1 C5:1 A4:1 F#4:1 |
	Eb5:1.5 D5:.5 Bb4:2 | C5:1.5 D5:.5 F5:2 | D5:1 Bb4:1 G4:2 | F4:1 Bb4:1 D5:2 |
	Eb5:1 D5:1 C5:2 | D5:1 Bb4:1 G4:2 | A4:1.5 Bb4:.5 C5:2 | F#4:1 A4:1 D5:2 |
	G4:4 | D4:2 G4:2 | Bb4:4 | G4:2 Eb4:2 | C5:4 | Eb5:2 C5:2 | D5:4 | F#4:2 A4:2`;

/** The first phase: a horn that measures its rival over a heavy step. */
export function bossFirst(): Score {
	let chords = harmony(BOSS_CHORDS);
	return {
		tempo: 150,
		length: 96,
		tracks: [
			{ name: "melody", instrument: HORN, notes: line(BOSS_CALL), gain: 0.62 },
			{
				name: "bass",
				instrument: BASS,
				notes: figure(chords, {
					beats: 4,
					lowest: 38,
					steps: [
						[0, 0.45, 0, 0.95],
						[0.5, 0.4, 0, 0.6],
						[1.5, 0.45, 0, 0.75],
						[2, 0.45, 2, 0.8],
						[3, 0.45, 0, 0.75],
						[3.5, 0.4, 3, 0.6],
					],
				}),
				gain: 0.27,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords, 55, 0.6), gain: 0.09 },
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(96, 4, [
					[0, 1],
					[1.5, 0.6],
					[3, 0.75],
				]),
				gain: 0.34,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.15 }],
	};
}

/** What the second phase adds: the drums at a gallop, and strings that answer above the horn. */
export function bossSecond(): Score {
	return {
		tempo: 150,
		length: 96,
		tracks: [
			{
				name: "melody",
				instrument: STRINGS,
				notes: line(`
					Bb5:4 | A5:2 G5:2 | G5:4 | Eb5:2 G5:2 | Bb5:4 | D6:2 Bb5:2 | G5:4 | F#5:4 |
					G5:4 | A5:4 | Bb5:4 | F5:4 | G5:2 Eb5:2 | D5:4 | F#5:4 | A5:4 |
					D5:2 G5:2 | Bb5:4 | G5:2 Bb5:2 | Bb5:4 | G5:2 C6:2 | G5:4 | A5:2 F#5:2 | D5:4`),
				gain: 0.6,
			},
			{
				name: "snare",
				instrument: SNARE,
				notes: beat(96, 4, [
					[1, 0.7],
					[1.5, 0.35],
					[1.75, 0.4],
					[3, 0.75],
					[3.5, 0.4],
					[3.75, 0.45],
				]),
				gain: 1.6,
			},
			{
				name: "shaker",
				instrument: SHAKER,
				notes: beat(96, 1, [
					[0, 0.55],
					[0.5, 0.35],
					[0.75, 0.4],
				]),
				gain: 0.12,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.15 }],
	};
}

/** What the last phase adds: the call at full breath, voices, and no beat without a blow. */
export function bossLast(): Score {
	let chords = harmony(BOSS_CHORDS);
	return {
		tempo: 150,
		length: 96,
		tracks: [
			{ name: "melody", instrument: BRASS, notes: shifted(line(BOSS_CALL), 12), gain: 0.5 },
			{ name: "choir", instrument: CHOIR, notes: hold(chords, 62, 0.7), gain: 0.13 },
			{
				name: "run",
				instrument: HARP,
				notes: figure(chords, {
					beats: 2,
					lowest: 67,
					steps: [0, 1, 2, 3, 2, 1, 2, 1].map((voice, index): Step => [
						index / 4,
						0.25,
						voice,
						index % 4 === 0 ? 0.75 : 0.5,
					]),
				}),
				gain: 0.16,
			},
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(96, 2, [
					[0.5, 0.6],
					[1, 0.85],
					[1.75, 0.55],
				]),
				gain: 0.26,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.15 }],
	};
}

/** The town's first streets with their light gone: the same steps over minor chords. */
const BEFORE_CHORDS = "Gm:4 | Cm:4 | Gm:4 | D:4 | Eb:4 | F:4 | Gm:2 D:2 | Gm:4 |";

/** The town's melody as whoever went before remembers it. */
const BEFORE_MELODY = TOWN_MELODY.split("\n")
	.slice(0, 5)
	.join("\n")
	.replaceAll("B4", "Bb4")
	.replaceAll("E5", "Eb5")
	.replaceAll("F#5", "F5");

/** Whoever went before: the town's melody, alone and slow, on the rim of a glass. */
export function before(): Score {
	let chords = harmony(BEFORE_CHORDS.repeat(2));
	return {
		tempo: 72,
		length: 64,
		tracks: [
			{ name: "melody", instrument: GLASS, notes: line(BEFORE_MELODY), gain: 0.6 },
			{
				name: "harp",
				instrument: HARP,
				notes: figure(chords, {
					beats: 2,
					lowest: 43,
					steps: [
						[0, 1, 0, 0.75],
						[0.5, 0.8, 2, 0.45],
						[1, 0.8, 3, 0.5],
					],
				}),
				gain: 0.2,
			},
			{ name: "choir", instrument: CHOIR, notes: hold(chords.slice(8), 55, 0.5), gain: 0.06 },
			{
				name: "drone",
				instrument: DRONE,
				notes: chords.map(({ at, length, pitches }) => ({
					at,
					length,
					pitch: above(pitches[0]!, 38),
					velocity: 0.7,
				})),
				gain: 0.1,
			},
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(64, 8, [
					[0, 0.8],
					[0.75, 0.45],
				]),
				gain: 0.42,
			},
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
	};
}

/** The fight against whoever went before, over their own melody: the town's steps, now a duel. */
export function beforeFight(): Score {
	let chords = stretch(harmony(BEFORE_CHORDS), 2);
	return {
		tempo: 144,
		length: 64,
		tracks: [
			{
				name: "melody",
				instrument: HORN,
				notes: line(`
					G4:1 A4:.5 D5:1.5 C5:.5 Bb4:.5 | G4:1 Bb4:1 D5:2 | C5:1 Eb5:1.5 D5:.5 C5:1 | G4:1 C5:1 Eb5:2 |
					Bb4:1 G4:1 Bb4:.5 C5:.5 D5:1 | G5:1.5 F5:.5 D5:2 | A4:1 D5:1 F#5:2 | A5:1 F#5:1 D5:1 C5:1 |
					G5:1.5 F5:.5 Eb5:2 | Bb4:1 Eb5:1 G5:2 | A5:1.5 G5:.5 F5:2 | C5:1 F5:1 A4:2 |
					Bb4:1 D5:1 G5:2 | F#5:1 D5:1 A4:2 | G5:1.5 D5:.5 Bb4:2 | G4:3 -:1`),
				gain: 0.6,
			},
			{
				name: "bells",
				instrument: CELESTA,
				notes: figure(chords, {
					beats: 4,
					lowest: 67,
					steps: [
						[0, 1, 3, 0.6],
						[1.5, 1, 2, 0.45],
						[3, 1, 1, 0.5],
					],
				}),
				gain: 0.12,
			},
			{
				name: "bass",
				instrument: BASS,
				notes: figure(chords, {
					beats: 4,
					lowest: 38,
					steps: [0, 0, 2, 0, 3, 0, 2, 0].map((voice, index): Step => [
						index / 2,
						0.42,
						voice,
						index % 2 === 0 ? 0.9 : 0.6,
					]),
				}),
				gain: 0.22,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords, 55, 0.6), gain: 0.1 },
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(64, 4, [
					[0, 1],
					[1.5, 0.65],
					[2.5, 0.55],
					[3, 0.8],
				]),
				gain: 0.32,
			},
			{
				name: "snare",
				instrument: SNARE,
				notes: beat(64, 4, [
					[1, 0.65],
					[3, 0.75],
					[3.75, 0.45],
				]),
				gain: 1.9,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.16 }],
	};
}
