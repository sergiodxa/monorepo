/**
 * The music of what a journey reaches: a city under the ground, and the end of the story. Both are
 * bright, and both go back to the step up and the leap of the title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Score } from "@sdxc/synth";

import { BASS, CHOIR, DRUM, FLUTE, HARP, HORN, LUTE, SHAKER, STRINGS } from "./instruments";
import { beat, figure, harmony, hold, line, shifted } from "./notation";

/** A floor city: a lute among stalls and lanterns, with the rock's echo over the roofs. */
export function city(): Score {
	let chords = harmony(`
		F:4 | Bb:4 | F:4 | C:4 | Dm:4 | Gm:4 | C:4 | F:4 |
		F:4 | Bb:4 | F:4 | C:4 | Dm:4 | Gm:4 | C:4 | F:4 |
		Bb:4 | C:4 | Am:4 | Dm:4 | Gm:4 | C:4 | F:4 | F:4`);
	return {
		tempo: 104,
		length: 96,
		tracks: [
			{
				name: "melody",
				instrument: LUTE,
				notes: line(`
					F4:.5 G4:.5 C5:1 A4:1 C5:1 | D5:1.5 C5:.5 Bb4:2 | A4:.5 Bb4:.5 C5:1 F5:2 | E5:1 D5:.5 C5:.5 G4:2 |
					F5:.5 E5:.5 D5:1 A4:2 | Bb4:1 D5:1 G4:2 | C5:.5 D5:.5 E5:1 G4:1 Bb4:1 | A4:3 -:1 |
					F4:.5 G4:.5 C5:1 A4:1 C5:1 | D5:1.5 F5:.5 Bb5:2 | A5:1 F5:1 C5:2 | G5:1 E5:1 C5:2 |
					F5:.5 E5:.5 D5:1 A4:2 | Bb4:1 D5:1 G5:2 | E5:1 G5:1 C5:1 E5:1 | F5:3 -:1 |
					D5:2 F5:2 | E5:1.5 D5:.5 C5:2 | C5:2 E5:2 | D5:1.5 C5:.5 A4:2 |
					Bb4:1 A4:1 G4:1 D5:1 | C5:1 Bb4:1 G4:2 | A4:1 C5:1 F5:2 | C5:2 A4:2`),
				gain: 0.75,
			},
			{
				name: "harp",
				instrument: HARP,
				notes: figure(chords, {
					beats: 4,
					lowest: 53,
					steps: [
						[1, 0.5, 1, 0.6],
						[1.5, 0.5, 2, 0.5],
						[3, 0.5, 3, 0.6],
						[3.5, 0.5, 2, 0.45],
					],
				}),
				gain: 0.17,
			},
			{
				name: "bass",
				instrument: BASS,
				notes: figure(chords, {
					beats: 4,
					lowest: 40,
					steps: [
						[0, 1.2, 0, 0.9],
						[1.5, 0.4, 0, 0.5],
						[2, 1.2, 2, 0.75],
					],
				}),
				gain: 0.22,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords.slice(16), 53, 0.6), gain: 0.07 },
			{
				name: "shaker",
				instrument: SHAKER,
				notes: beat(96, 2, [
					[0.5, 0.35],
					[1, 0.65],
					[1.75, 0.35],
				]),
				gain: 0.1,
			},
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(96, 8, [
					[0, 0.6],
					[2.5, 0.35],
					[4, 0.5],
					[7, 0.35],
				]),
				gain: 0.16,
			},
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.24 }],
	};
}

/** The ending: the title's call answered by the town's steps, in the same key at last. */
export function ending(): Score {
	let chords = harmony(`
		D:4 | G:4 | D:4 | A:4 | Bm:4 | G:4 | Em:4 | A:4 |
		D:4 | G:4 | D:4 | A:4 | Bm:4 | G:4 | A:4 | D:4 |
		G:4 | A:4 | F#m:4 | Bm:4 | Em:4 | A:4 | D:4 | D:4`);
	let melody = line(`
		D5:1.5 E5:.5 A5:2 | B5:1.5 A5:.5 G5:2 | F#5:1 D5:1 A4:2 | E5:3 -:1 |
		F#5:1.5 E5:.5 D5:2 | B4:1 D5:1 G5:2 | G5:1 F#5:1 E5:2 | C#5:2 E5:2 |
		D5:1 E5:.5 A5:1.5 G5:.5 F#5:.5 | G5:1 B5:1.5 A5:.5 G5:1 | F#5:1 D5:1 F#5:.5 G5:.5 A5:1 | E5:3 -:1 |
		B5:1 A5:.5 F#5:1.5 D5:1 | G5:1.5 F#5:.5 D5:1 B4:1 | E5:1 A5:1 E5:1 C#5:1 | D5:4 |
		B5:1.5 A5:.5 G5:2 | A5:1.5 G5:.5 E5:2 | A5:1 F#5:1 C#5:2 | D5:1 F#5:1 B5:2 |
		G5:1.5 F#5:.5 E5:2 | C#5:1 E5:1 A5:2 | F#5:2 E5:2 | D5:4`);
	return {
		tempo: 84,
		length: 96,
		tracks: [
			{ name: "melody", instrument: FLUTE, notes: melody, gain: 0.52 },
			{
				name: "horn",
				instrument: HORN,
				notes: shifted(melody, -12).filter(({ at }) => at >= 32),
				gain: 0.24,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords, 57, 0.7), gain: 0.12 },
			{ name: "choir", instrument: CHOIR, notes: hold(chords.slice(16), 62, 0.6), gain: 0.07 },
			{
				name: "harp",
				instrument: HARP,
				notes: figure(chords, {
					beats: 4,
					lowest: 50,
					steps: [
						[0, 0.6, 0, 0.8],
						[0.5, 0.6, 1, 0.5],
						[1, 0.6, 2, 0.6],
						[1.5, 0.6, 3, 0.55],
						[2.5, 0.6, 2, 0.5],
						[3, 0.6, 1, 0.5],
					],
				}),
				gain: 0.2,
			},
			{
				name: "bass",
				instrument: BASS,
				notes: figure(chords, {
					beats: 4,
					lowest: 38,
					steps: [
						[0, 1.8, 0, 0.9],
						[2, 1.6, 2, 0.6],
					],
				}),
				gain: 0.34,
			},
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(96, 8, [
					[0, 0.7],
					[6, 0.4],
					[7, 0.5],
				]),
				gain: 0.32,
			},
		],
		effects: [{ type: "reverb", size: 0.75, mix: 0.25 }],
	};
}
