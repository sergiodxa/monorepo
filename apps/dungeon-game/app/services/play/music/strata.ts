/**
 * The strata below the caves and their fights. Each lasts what the caves' theme does, whatever its
 * tempo, and says its chords twice, so its fight, half as long, lies over either half in time. Every
 * one keeps the pulse of the dungeon, two beats close together, on the same seconds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Instrument, Note, Score, Track } from "@sdxc/synth";

import { beatSeconds } from "@sdxc/synth";

import type { Harmony, Step } from "./notation";

import {
	ANVIL,
	BASS,
	BRASS,
	CELESTA,
	CHOIR,
	DRONE,
	DRUM,
	GLASS,
	HARP,
	HEART,
	HORN,
	MARIMBA,
	REED,
	SHAKER,
	SNARE,
	STRINGS,
	WIND,
} from "./instruments";
import { above, beat, figure, harmony, hold, line, shifted, stretch } from "./notation";

/** Seconds between one pulse of the dungeon and the next, and between the two beats of a pulse. */
const PULSE = { every: 20 / 3, second: 0.625 } as const;

/** The pulse of the dungeon under a theme, at whatever tempo it goes. */
function pulse(tempo: number, length: number, gain: number): Track {
	let second = beatSeconds(tempo);
	return {
		name: "pulse",
		instrument: DRUM,
		notes: beat(length, PULSE.every / second, [
			[0, 0.8],
			[PULSE.second / second, 0.4],
		]),
		gain,
	};
}

/** The root and the fifth of each chord, held low. */
function drone(chords: ReadonlyArray<Harmony>, lowest: number): Note[] {
	return chords.flatMap(({ at, length, pitches: [root, , fifth] }) =>
		[root!, fifth!].map((pitch) => ({ at, length, pitch: above(pitch, lowest), velocity: 0.7 })),
	);
}

/** A bass that never stops, the ground of every fight: beat, note of the chord and how hard. */
function drive(
	chords: ReadonlyArray<Harmony>,
	lowest: number,
	voices: ReadonlyArray<number>,
): Note[] {
	return figure(chords, {
		beats: voices.length / 2,
		lowest,
		steps: voices.map((voice, index): Step => [
			index / 2,
			0.42,
			voice,
			index % 2 === 0 ? 0.9 : 0.6,
		]),
	});
}

/** What tells one fight from another; the rest of the band is the same in all of them. */
interface Battle {
	tempo: number;
	meter?: [number, number];
	length: number;
	chords: Harmony[];
	melody: string;
	lead: Instrument;
	bass: { lowest: number; voices: ReadonlyArray<number> };
	/** How often the drums repeat, in beats, and when each is struck. */
	bar: number;
	drum: ReadonlyArray<readonly [number, number]>;
	snare: ReadonlyArray<readonly [number, number]>;
	/** What only this stratum's fight has. */
	own?: Track[];
}

/** A stratum's fight, which lies over its theme beat by beat. */
function battle({
	bar,
	bass,
	chords,
	drum,
	lead,
	length,
	melody,
	meter,
	own,
	snare,
	tempo,
}: Battle): Score {
	return {
		tempo,
		length,
		...(meter === undefined ? {} : { meter }),
		tracks: [
			{ name: "melody", instrument: lead, notes: line(melody), gain: 0.62 },
			{
				name: "bass",
				instrument: BASS,
				notes: drive(chords, bass.lowest, bass.voices),
				gain: 0.23,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords, 57, 0.6), gain: 0.1 },
			{ name: "drum", instrument: DRUM, notes: beat(length, bar, drum), gain: 0.32 },
			{ name: "snare", instrument: SNARE, notes: beat(length, bar, snare), gain: 2 },
			...(own ?? []),
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.12 }],
	};
}

/** The chords of the buried forest, half of its theme. */
const FOREST = "Am:3 | Am:3 | D:3 | Am:3 | Am:3 | C:3 | G:3 | Em:3 | Am:3 | D:3 | Em:3 | Am:3 |";

/** The buried forest: a reed among roots, and small wood that answers from where nobody is seen. */
export function forest(): Score {
	let chords = harmony(FOREST.repeat(2));
	return {
		tempo: 81,
		meter: [3, 4],
		length: 72,
		tracks: [
			{
				name: "melody",
				instrument: REED,
				notes: line(`
					-:3 | A4:1 B4:.5 E5:1.5 | D5:1.5 C5:.5 A4:1 | -:3 | -:3 | C5:1 D5:.5 G5:1.5 |
					D5:1 B4:2 | -:3 | -:3 | A4:1 B4:.5 F#5:1.5 | E5:1 D5:1 B4:1 | A4:3 |
					-:3 | E4:1 G4:.5 A4:1.5 | F#4:3 | -:3 | A4:1 B4:.5 E5:1.5 | G5:1 E5:1 C5:1 |
					D5:3 | B4:1 G4:1 E4:1 | -:3 | F#4:1 A4:.5 D5:1.5 | B4:3 | -:3`),
				gain: 0.5,
			},
			{
				name: "marimba",
				instrument: MARIMBA,
				notes: figure(chords, {
					beats: 3,
					lowest: 57,
					steps: [
						[0.5, 0.3, 2, 0.5],
						[1, 0.3, 1, 0.65],
						[2, 0.3, 3, 0.45],
						[2.25, 0.3, 2, 0.35],
					],
				}),
				gain: 0.17,
			},
			{ name: "drone", instrument: DRONE, notes: drone(chords, 40), gain: 0.1 },
			{
				name: "rustle",
				instrument: SHAKER,
				notes: beat(72, 6, [
					[2.5, 0.35],
					[2.75, 0.5],
					[5.25, 0.3],
				]),
				gain: 0.14,
			},
			pulse(81, 72, 0.28),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.28 }],
	};
}

/** The fight of the buried forest, a chase in three. */
export function forestFight(): Score {
	return battle({
		tempo: 162,
		meter: [3, 4],
		length: 72,
		chords: stretch(harmony(FOREST), 2),
		lead: HORN,
		melody: `
			A4:1 B4:.5 E5:1.5 | D5:1 C5:1 B4:1 | A4:1 C5:.5 E5:1.5 | A5:2 G5:1 |
			F#5:1.5 E5:.5 D5:1 | A4:3 | C5:1 B4:.5 A4:1.5 | E4:2 -:1 |
			A4:1 B4:.5 E5:1.5 | C5:1 D5:1 E5:1 | G5:1.5 E5:.5 C5:1 | E5:2 G5:1 |
			D5:1.5 B4:.5 G4:1 | B4:1 D5:1 G5:1 | E5:1.5 G5:.5 B4:1 | E5:3 |
			A5:1 G5:.5 E5:1.5 | C5:1 E5:1 A4:1 | A4:1 D5:.5 F#5:1.5 | A5:2 F#5:1 |
			G5:1 F#5:.5 E5:1.5 | B4:1 D5:1 G5:1 | E5:1 C5:.5 A4:1.5 | A4:2 -:1`,
		bass: { lowest: 40, voices: [0, 0, 3, 0, 2, 0] },
		bar: 6,
		drum: [
			[0, 0.95],
			[1.5, 0.55],
			[3, 0.8],
			[5, 0.6],
		],
		snare: [
			[2, 0.55],
			[4, 0.7],
			[5.5, 0.4],
		],
		own: [
			{
				name: "marimba",
				instrument: MARIMBA,
				notes: figure(stretch(harmony(FOREST), 2), {
					beats: 3,
					lowest: 69,
					steps: [0, 0.5, 1, 1.5, 2, 2.5].map((at, index): Step => [
						at,
						0.3,
						[0, 2, 1, 3, 2, 1][index]!,
						index % 3 === 0 ? 0.7 : 0.45,
					]),
				}),
				gain: 0.14,
			},
		],
	});
}

/** The chords of the flooded ruins, half of its theme. */
const RUINS = "Cm:3 | Ab:3 | Eb:3 | Bb:3 | Fm:3 | Cm:3 | Ab:3 | G:3 |";

/** The flooded ruins: a glass over water that keeps rocking. */
export function ruins(): Score {
	let chords = harmony(RUINS.repeat(2));
	return {
		tempo: 54,
		meter: [3, 4],
		length: 48,
		tracks: [
			{
				name: "melody",
				instrument: GLASS,
				notes: line(`
					C5:1 D5:.5 G5:1.5 | Eb5:3 | -:3 | F5:1 D5:.5 Bb4:1.5 | C5:3 | -:3 | Eb5:1 D5:.5 C5:1.5 | B4:3 |
					G4:1 C5:.5 Eb5:1.5 | C5:3 | G5:1 F5:.5 Eb5:1.5 | D5:3 | Ab4:1 C5:.5 F5:1.5 | Eb5:1 D5:1 C5:1 |
					C5:3 | D5:1 B4:1 G4:1`),
				gain: 0.6,
			},
			{
				name: "water",
				instrument: HARP,
				notes: figure(chords, {
					beats: 3,
					lowest: 48,
					steps: [
						[0, 0.8, 0, 0.75],
						[0.5, 0.5, 2, 0.45],
						[1, 0.5, 3, 0.55],
						[1.5, 0.5, 1, 0.4],
						[2, 0.5, 2, 0.5],
						[2.5, 0.5, 3, 0.35],
					],
				}),
				gain: 0.22,
			},
			{ name: "drone", instrument: DRONE, notes: drone(chords, 36), gain: 0.1 },
			{
				name: "drops",
				instrument: CELESTA,
				notes: line(`-:4.5 G6:.5 -:7 C6:.5 -:11.5 | -:5.25 Eb6:.5 -:9.25 G6:.25 C6:.25 -:8.5`, 0.5),
				gain: 0.14,
				effects: [{ type: "delay", time: 0.5, feedback: 0.45, mix: 0.4 }],
			},
			pulse(54, 48, 0.3),
		],
		effects: [{ type: "reverb", size: 0.95, mix: 0.38 }],
	};
}

/** The fight of the flooded ruins, waves that break on the first beat. */
export function ruinsFight(): Score {
	let chords = stretch(harmony(RUINS), 2);
	return battle({
		tempo: 108,
		meter: [3, 4],
		length: 48,
		chords,
		lead: HORN,
		melody: `
			C4:1 D4:.5 G4:1.5 | F4:.5 Eb4:.5 D4:1 C4:1 | C5:1.5 Bb4:.5 Ab4:1 | Eb4:1 Ab4:2 |
			G4:1 Bb4:.5 Eb5:1.5 | D5:.5 Eb5:.5 Bb4:2 | F5:1 D5:.5 Bb4:1.5 | D5:1 F4:2 |
			Ab4:1 C5:.5 F5:1.5 | Eb5:1 C5:2 | G5:1.5 F5:.5 Eb5:1 | D5:.5 Eb5:.5 C5:2 |
			Eb5:1 C5:.5 Ab4:1.5 | C5:1 Ab4:1 C5:1 | B4:1 D5:.5 G5:1.5 | F5:1 D5:1 B4:1`,
		bass: { lowest: 36, voices: [0, 2, 3, 2, 1, 2] },
		bar: 3,
		drum: [
			[0, 0.95],
			[0.75, 0.45],
			[1.5, 0.75],
			[2.5, 0.5],
		],
		snare: [
			[1, 0.6],
			[2, 0.7],
			[2.75, 0.4],
		],
		own: [
			{
				name: "waves",
				instrument: HARP,
				notes: figure(chords, {
					beats: 1.5,
					lowest: 60,
					steps: [0, 1, 2, 3, 2, 1].map((voice, index): Step => [index / 4, 0.25, voice, 0.5]),
				}),
				gain: 0.16,
			},
		],
	});
}

/** The chords of the forge of the deep, half of its theme. */
const FORGE = "Em:4 | Em:4 | F:4 | Em:4 | Am:4 | C:4 | F:4 | Em:4 |";

/** The forge of the deep: hammers that keep working with nobody at them, and a horn over the fire. */
export function forge(): Score {
	let chords = harmony(FORGE.repeat(2));
	return {
		tempo: 72,
		length: 64,
		tracks: [
			{
				name: "melody",
				instrument: HORN,
				notes: line(`
					-:4 | E4:1.5 F4:.5 B4:2 | A4:1 G4:1 F4:2 | E4:4 | -:4 | -:2 C5:1 B4:1 | A4:1 F4:3 | E4:4 |
					-:4 | E4:1.5 F4:.5 B4:2 | C5:1 A4:1 F4:2 | G4:1 F4:1 E4:2 | A4:1.5 B4:.5 C5:2 | G4:4 |
					F4:1 G4:1 A4:2 | B4:4`),
				gain: 0.5,
				effects: [{ type: "lowpass", cutoff: 1600 }],
			},
			{
				name: "bass",
				instrument: BASS,
				notes: figure(chords, {
					beats: 4,
					lowest: 40,
					steps: [
						[0, 0.7, 0, 0.8],
						[1.5, 0.4, 0, 0.5],
						[2, 0.7, 2, 0.6],
						[3.5, 0.4, 0, 0.5],
					],
				}),
				gain: 0.2,
			},
			{ name: "drone", instrument: DRONE, notes: drone(chords, 40), gain: 0.1 },
			{
				name: "anvil",
				instrument: ANVIL,
				notes: beat(64, 8, [
					[1, 0.6],
					[2.5, 0.35],
					[3, 0.55],
					[5, 0.6],
					[7, 0.5],
					[7.5, 0.3],
				]),
				gain: 0.1,
				effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
			},
			pulse(72, 64, 0.36),
		],
		effects: [{ type: "reverb", size: 0.75, mix: 0.25 }],
	};
}

/** The fight of the forge, with every hammer at work. */
export function forgeFight(): Score {
	return battle({
		tempo: 144,
		length: 64,
		chords: stretch(harmony(FORGE), 2),
		lead: BRASS,
		melody: `
			E4:1 F4:.5 G4:.5 B4:2 | A4:.5 G4:.5 F4:.5 G4:.5 E4:2 | E4:1 F4:.5 G4:.5 B4:1 D5:1 | B4:3 -:1 |
			C5:1.5 B4:.5 A4:2 | F4:1 A4:1 C5:2 | B4:1.5 A4:.5 G4:2 | F4:1 G4:1 E4:2 |
			A4:1 B4:.5 C5:.5 E5:2 | D5:.5 C5:.5 B4:1 A4:2 | G4:1 C5:1 E5:2 | D5:1 C5:1 G4:2 |
			F5:1.5 E5:.5 C5:2 | A4:1 C5:1 F4:2 | E5:1 D5:1 B4:2 | G4:1 F4:1 E4:2`,
		bass: { lowest: 40, voices: [0, 0, 0, 3, 0, 0, 2, 3] },
		bar: 4,
		drum: [
			[0, 0.95],
			[1, 0.6],
			[2, 0.9],
			[2.5, 0.5],
			[3, 0.6],
		],
		snare: [
			[1, 0.65],
			[3, 0.7],
			[3.5, 0.4],
		],
		own: [
			{
				name: "anvil",
				instrument: ANVIL,
				notes: beat(64, 4, [
					[0.5, 0.5],
					[1.5, 0.35],
					[2, 0.6],
					[3.5, 0.45],
				]),
				gain: 0.12,
			},
		],
	});
}

/** The chords of the frozen underworld, half of its theme. */
const FROZEN = "Bm:4 | Bm:4 | G:4 | G:4 | Em:4 | Em:4 | F#m:4 | F#m:4 |";

/** The frozen underworld: bells far apart, and the wind of a place with no sky. */
export function frozen(): Score {
	let chords = harmony(FROZEN.repeat(2));
	return {
		tempo: 72,
		length: 64,
		tracks: [
			{
				name: "melody",
				instrument: CELESTA,
				notes: line(`
					-:4 | B4:1.5 C#5:.5 F#5:2 | E5:1 D5:3 | -:4 | -:4 | E5:1 F#5:1 B5:2 | A5:4 | -:4 |
					-:4 | F#5:1.5 E5:.5 D5:2 | B4:4 | -:4 | G4:1 B4:1 E5:2 | D5:1 B4:3 | C#5:4 | -:4`),
				gain: 0.6,
				effects: [{ type: "delay", time: 1.5, feedback: 0.3, mix: 0.25 }],
			},
			{ name: "choir", instrument: CHOIR, notes: hold(chords, 59, 0.5), gain: 0.05 },
			{ name: "drone", instrument: DRONE, notes: drone(chords, 42), gain: 0.07 },
			{
				name: "wind",
				instrument: WIND,
				notes: [2, 18, 30, 44].map((at) => ({ at, length: 6, pitch: 60, velocity: 0.7 })),
				gain: 0.05,
			},
			pulse(72, 64, 0.24),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
	};
}

/** The fight of the frozen underworld, where the bells fall like hail. */
export function frozenFight(): Score {
	let chords = stretch(harmony(FROZEN), 2);
	return battle({
		tempo: 144,
		length: 64,
		chords,
		lead: HORN,
		melody: `
			B4:1.5 C#5:.5 F#5:2 | E5:.5 D5:.5 C#5:.5 D5:.5 B4:2 | F#4:1 B4:1 D5:1 F#5:1 | E5:1 D5:1 C#5:2 |
			D5:1.5 C#5:.5 B4:2 | G4:1 B4:1 D5:2 | G5:1.5 F#5:.5 D5:2 | B4:4 |
			E5:1.5 F#5:.5 G5:2 | B4:1 E5:1 G5:2 | F#5:.5 E5:.5 D5:1 E5:2 | B4:3 -:1 |
			A4:1 C#5:1 F#5:2 | E5:1 C#5:1 A4:2 | C#5:1.5 B4:.5 A4:2 | F#4:1 A4:1 C#5:2`,
		bass: { lowest: 35, voices: [0, 0, 2, 0, 3, 0, 2, 0] },
		bar: 8,
		drum: [
			[0, 0.95],
			[1.5, 0.6],
			[3, 0.6],
			[4, 0.85],
			[6.5, 0.6],
		],
		snare: [
			[2, 0.65],
			[6, 0.7],
			[7, 0.4],
			[7.5, 0.5],
		],
		own: [
			{
				name: "hail",
				instrument: CELESTA,
				notes: figure(chords, {
					beats: 2,
					lowest: 71,
					steps: [3, 2, 1, 2].map((voice, index): Step => [index / 2, 0.4, voice, 0.5]),
				}),
				gain: 0.1,
			},
		],
	});
}

/** The chords of the Abyss, half of its theme. */
const ABYSS = "Ebm:5 | Ebm:5 | B:5 | Bb:5 | Ebm:5 | Abm:5 | B:5 | Bb:5 |";

/** The Abyss: voices in five, so the ground is never where the foot expects it. */
export function abyss(): Score {
	let chords = harmony(ABYSS.repeat(2));
	return {
		tempo: 90,
		meter: [5, 4],
		length: 80,
		tracks: [
			{
				name: "melody",
				instrument: CHOIR,
				notes: line(`
					-:5 | Eb4:1.5 F4:.5 Bb4:3 | B4:1 Gb4:4 | F4:5 | -:5 | Ab4:2 B4:1 Eb5:2 | Gb4:1 B4:1 Eb5:3 | D5:5 |
					-:5 | Bb4:2 Gb4:1 Eb4:2 | -:5 | F4:1 D4:1 Bb3:3 | Eb4:1.5 F4:.5 Bb4:3 | Ab4:1 B4:4 | Gb4:5 | F4:3 D4:2`),
				gain: 0.8,
			},
			{ name: "drone", instrument: DRONE, notes: drone(chords, 35), gain: 0.16 },
			{
				name: "harp",
				instrument: HARP,
				notes: figure(chords, {
					beats: 5,
					lowest: 51,
					steps: [
						[0, 1.2, 0, 0.6],
						[2, 0.8, 2, 0.4],
						[3.5, 0.8, 1, 0.45],
					],
				}),
				gain: 0.13,
			},
			pulse(90, 80, 0.42),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.42 }],
	};
}

/** What is called out in the fight of the Abyss, by the brass and by the voices under it. */
const ABYSS_CALL = `
	Eb4:1.5 F4:.5 Bb4:3 | Ab4:1 Gb4:1 F4:1 Eb4:2 | Gb4:1.5 Ab4:.5 Bb4:3 | Eb5:2 D5:1 Bb4:2 |
	B4:1.5 Bb4:.5 Gb4:3 | Eb4:1 Gb4:1 B4:3 | D5:1.5 Eb5:.5 F5:3 | D5:2 Bb4:1 F4:2 |
	Gb5:1.5 F5:.5 Eb5:3 | Bb4:1 D5:1 Eb5:3 | Eb5:1.5 B4:.5 Ab4:3 | B4:2 Ab4:1 Eb4:2 |
	Gb4:1 B4:1 Eb5:3 | F5:1 Eb5:1 B4:3 | D5:2 F5:1 Bb4:2 | Ab4:1 F4:1 D4:3`;

/** The fight of the Abyss, five beats that never let anybody rest. */
export function abyssFight(): Score {
	let chords = stretch(harmony(ABYSS), 2);
	return battle({
		tempo: 180,
		meter: [5, 4],
		length: 80,
		chords,
		lead: BRASS,
		melody: ABYSS_CALL,
		bass: { lowest: 39, voices: [0, 0, 2, 0, 3, 0, 0, 2, 3, 2] },
		bar: 5,
		drum: [
			[0, 0.95],
			[1.5, 0.6],
			[3, 0.85],
			[4, 0.55],
		],
		snare: [
			[2, 0.6],
			[4, 0.65],
			[4.5, 0.45],
		],
		own: [{ name: "choir", instrument: CHOIR, notes: shifted(line(ABYSS_CALL), -12), gain: 0.3 }],
	});
}

/** How near the heart of the dungeon is heard: how much of it gets through the rock, in hertz. */
const NEARNESS = { far: 140, near: 320, close: 900 } as const;

/**
 * The heart of the dungeon alone, one pulse long, to lie over any stratum. Closer means clearer as
 * well as louder, since less rock is left in between.
 */
export function heart(nearness: keyof typeof NEARNESS): Score {
	return {
		tempo: 72,
		length: 8,
		tracks: [
			{
				name: "heart",
				instrument: HEART,
				notes: beat(8, 8, [
					[0, 1],
					[0.75, 0.6],
				]),
			},
		],
		effects: [
			{ type: "lowpass", cutoff: NEARNESS[nearness] },
			{ type: "reverb", size: 0.8, mix: 0.25 },
		],
	};
}
