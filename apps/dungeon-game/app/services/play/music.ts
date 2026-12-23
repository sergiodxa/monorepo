/**
 * The game's music, written as scores and rendered to samples that loop with no joint. One motif, a
 * step up, a leap and a walk back down, opens the title, the town and the dungeon, each in its own
 * key. The night is the town's melody at rest, and the fight lies over the dungeon beat by beat.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Instrument, Note, Score, Track } from "@sdxc/synth";

import { beatSeconds, noteNumber, PRESETS, renderScore, scoreBeats } from "@sdxc/synth";

/** Samples per second of the music, half of the sounds', which halves what each theme keeps in memory. */
export const MUSIC_RATE = 22_050;

/** Every theme of the game. */
export const THEMES = ["title", "town", "night", "indoors", "dungeon", "fight"] as const;

/** A theme of the game. */
export type Theme = (typeof THEMES)[number];

/**
 * How loud each theme is on average, in decibels under full scale. They stay under the sounds, so a
 * hit or a warning is always heard over them.
 */
export const LOUDNESS: Readonly<Record<Theme, number>> = {
	title: -20,
	town: -22,
	night: -25,
	indoors: -26,
	dungeon: -26,
	fight: -22,
};

/** Seconds of echo after the last beat, which sound over the first ones as the theme starts again. */
const RING = 6;

/** Notes written one after another as pitch and beats, with `-` for silence and `|` between bars. */
function line(text: string, velocity = 0.8): Note[] {
	let at = 0;
	let notes: Note[] = [];
	for (let word of text.split(/[\s|]+/).filter(Boolean)) {
		let [pitch = "", beats] = word.split(":");
		let length = Number(beats);
		if (pitch !== "-") notes.push({ at, length, pitch, velocity });
		at += length;
	}
	return notes;
}

/** A chord of an accompaniment: when it sounds, and its notes from the root up. */
interface Harmony {
	at: number;
	length: number;
	pitches: number[];
}

/** Chords written one after another as a root, `m` for a minor one, and beats. */
function harmony(text: string): Harmony[] {
	let at = 0;
	return text
		.split(/[\s|]+/)
		.filter(Boolean)
		.map((word) => {
			let [name = "", beats] = word.split(":");
			let isMinor = name.endsWith("m");
			let root = noteNumber(`${isMinor ? name.slice(0, -1) : name}0`);
			let length = Number(beats);
			at += length;
			return { at: at - length, length, pitches: [root, root + (isMinor ? 3 : 4), root + 7] };
		});
}

/** A pitch in the first octave that starts at another one, which keeps a part in its own register. */
function above(pitch: number, lowest: number): number {
	return lowest + ((((pitch - lowest) % 12) + 12) % 12);
}

/** The chords held in one register, so each voice moves as little as it can. */
function hold(chords: ReadonlyArray<Harmony>, lowest: number, velocity: number): Note[] {
	return chords.flatMap(({ at, length, pitches }) =>
		pitches.map((pitch) => ({ at, length, pitch: above(pitch, lowest), velocity })),
	);
}

/** One note of a figure: when, how long, which note of the chord (3 is the root an octave up). */
type Step = readonly [at: number, length: number, voice: number, velocity: number];

/** Plays a figure over the chords again and again, from a register, for as long as each chord lasts. */
function figure(
	chords: ReadonlyArray<Harmony>,
	{ beats, lowest, steps }: { beats: number; lowest: number; steps: ReadonlyArray<Step> },
): Note[] {
	return chords.flatMap(({ at: start, length: lasts, pitches }) => {
		let root = above(pitches[0]!, lowest);
		let voices = [...pitches.map((pitch) => root + pitch - pitches[0]!), root + 12];
		return Array.from({ length: Math.ceil(lasts / beats) }, (_, turn) =>
			steps
				.filter(([at]) => turn * beats + at < lasts)
				.map(([at, length, voice, velocity]) => ({
					at: start + turn * beats + at,
					length,
					pitch: voices[voice]!,
					velocity,
				})),
		).flat();
	});
}

/** A drum's part over a whole theme: the beats it sounds on in each stretch, and how hard. */
function beat(
	length: number,
	every: number,
	hits: ReadonlyArray<readonly [number, number]>,
): Note[] {
	return Array.from({ length: Math.ceil(length / every) }, (_, turn) =>
		hits.map(([at, velocity]) => ({ at: turn * every + at, length: 0.1, pitch: 60, velocity })),
	).flat();
}

/**
 * The same melody with only the notes that carry it, those on the strong beats and the long ones, each
 * held until the next.
 */
function rested(notes: ReadonlyArray<Note>): Note[] {
	let kept = notes.filter(({ at, length }) => at % 2 === 0 || length >= 1.5);
	return kept.map((note, index) => {
		let next = kept[index + 1]?.at ?? note.at + note.length;
		return { ...note, length: Math.min(4, next - note.at) };
	});
}

/** A wooden flute, the voice of the town. */
const FLUTE: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.7 },
		{ waveform: "triangle", gain: 0.45, detune: 5 },
		{ waveform: "sine", gain: 0.12, octave: 1 },
	],
	envelope: { attack: 0.035, decay: 0.25, sustain: 0.75, release: 0.16 },
};

/** A horn that opens as it is blown. */
const HORN: Instrument = {
	oscillators: [
		{ waveform: "saw", gain: 0.5 },
		{ waveform: "saw", gain: 0.4, detune: 8 },
		{ waveform: "triangle", gain: 0.4 },
	],
	envelope: { attack: 0.03, decay: 0.3, sustain: 0.7, release: 0.18 },
	filter: { type: "lowpass", cutoff: 700, envelope: 1500, tracking: 300 },
};

/** A plucked harp. */
const HARP: Instrument = {
	oscillators: [
		{ waveform: "triangle", gain: 0.8 },
		{ waveform: "sine", gain: 0.3, octave: 1 },
	],
	envelope: { attack: 0.003, decay: 0.7, sustain: 0, release: 0.25 },
};

/** Strings that swell under the rest. */
const STRINGS: Instrument = {
	oscillators: [
		{ waveform: "saw", gain: 0.5, detune: -6 },
		{ waveform: "saw", gain: 0.5, detune: 7 },
	],
	envelope: { attack: 0.35, decay: 0.4, sustain: 0.8, release: 0.7 },
	filter: { type: "lowpass", cutoff: 1100 },
};

/** A round bass, with enough of its upper notes for the speaker of a phone. */
const BASS: Instrument = {
	oscillators: [
		{ waveform: "triangle", gain: 0.8 },
		{ waveform: "saw", gain: 0.25 },
	],
	envelope: { attack: 0.006, decay: 0.45, sustain: 0.35, release: 0.12 },
	filter: { type: "lowpass", cutoff: 500, envelope: 500 },
};

/** Small bells, for the night and the rooms. */
const CELESTA: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.8 },
		{ waveform: "sine", gain: 0.18, octave: 2 },
	],
	envelope: { attack: 0.003, decay: 1.6, sustain: 0, release: 0.9 },
};

/** A deep breath of low strings, the floor of the dungeon. */
const DRONE: Instrument = {
	oscillators: [
		{ waveform: "saw", gain: 0.5, detune: -9 },
		{ waveform: "saw", gain: 0.5, detune: 9 },
		{ waveform: "sine", gain: 0.4 },
	],
	envelope: { attack: 1.6, decay: 1, sustain: 0.7, release: 1.8 },
	filter: { type: "lowpass", cutoff: 320 },
};

/** A great drum struck far away. */
const DRUM: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.8 },
		{ waveform: "triangle", gain: 0.3, octave: 1 },
	],
	envelope: { attack: 0.002, decay: 0.55, sustain: 0, release: 0.1 },
	sweep: { from: 9, time: 0.04 },
	fixedPitch: 38,
};

/** A field drum. */
const SNARE: Instrument = {
	...PRESETS.snare,
	filter: { type: "bandpass", cutoff: 1700, resonance: 0.1 },
};

/** A shaker. */
const SHAKER: Instrument = {
	...PRESETS.hat,
	envelope: { attack: 0.004, decay: 0.05, sustain: 0, release: 0.02 },
};

/** The title: the motif as a call to set out, on the flute and the horn. */
function title(): Score {
	let chords = harmony(`
		D:4 | G:2 A:2 | Bm:4 | G:4 | D:4 | C:4 | G:4 | A:4 |
		Bm:4 | G:4 | D:4 | A:4 | Bm:4 | C:4 | G:2 A:2 | A:4`);
	let melody = line(`
		D5:1.5 E5:.5 A5:2 | G5:1 F#5:1 E5:2 | F#5:1.5 G5:.5 B5:2 | A5:1 G5:1 D5:2 |
		D5:1.5 E5:.5 A5:2 | G5:1 E5:1 C5:2 | B4:1 D5:1 G5:1.5 F#5:.5 | E5:3 -:1 |
		D5:1 F#5:1 B5:2 | B5:.5 A5:.5 G5:1 D5:2 | A5:1.5 F#5:.5 D5:1 F#5:1 | E5:2 C#5:2 |
		D5:1 F#5:1 B5:2 | C6:1 B5:.5 A5:.5 G5:2 | B5:1 G5:1 A5:1 E5:1 | E5:1 F#5:.5 G5:.5 E5:2`);
	return {
		tempo: 96,
		length: 64,
		tracks: [
			{ name: "melody", instrument: FLUTE, notes: melody, gain: 0.5 },
			{
				name: "horn",
				instrument: HORN,
				notes: melody.map((note) => ({ ...note, pitch: noteNumber(note.pitch) - 12 })),
				gain: 0.26,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords, 57, 0.7), gain: 0.13 },
			{
				name: "harp",
				instrument: HARP,
				notes: figure(chords, {
					beats: 2,
					lowest: 50,
					steps: [
						[0, 0.5, 0, 0.8],
						[0.5, 0.5, 1, 0.6],
						[1, 0.5, 2, 0.7],
						[1.5, 0.5, 3, 0.6],
					],
				}),
				gain: 0.2,
			},
			{
				name: "bass",
				instrument: BASS,
				notes: figure(chords, {
					beats: 2,
					lowest: 38,
					steps: [
						[0, 1.4, 0, 0.9],
						[1.5, 0.45, 2, 0.6],
					],
				}),
				gain: 0.4,
			},
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(64, 8, [
					[0, 0.8],
					[6, 0.4],
					[7, 0.55],
				]),
				gain: 0.4,
			},
			{
				name: "snare",
				instrument: SNARE,
				notes: beat(64, 4, [
					[1, 0.5],
					[2.5, 0.25],
					[2.75, 0.3],
					[3, 0.55],
				]),
				gain: 1.1,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.2 }],
	};
}

/** The chords of the town, by day and by night. */
const TOWN_CHORDS = `
	G:4 | C:4 | G:4 | D:4 | Em:4 | Am:4 | G:2 D:2 | G:4 |
	G:4 | C:4 | G:4 | D:4 | Em:4 | Am:4 | G:2 D:2 | G:4 |
	C:4 | D:4 | Bm:4 | Em:4 | C:4 | D:4 | Am:4 | D:4`;

/** The melody of the town, by day and by night. */
const TOWN_MELODY = `
	G4:1 A4:.5 D5:1.5 C5:.5 B4:.5 | C5:1 E5:1.5 D5:.5 C5:1 | B4:1 G4:1 B4:.5 C5:.5 D5:1 | A4:3 -:1 |
	G4:1 A4:.5 E5:1.5 D5:.5 B4:.5 | C5:1.5 B4:.5 A4:1 C5:1 | B4:1 G4:1 A4:1 F#4:1 | G4:3 -:1 |
	G4:1 A4:.5 D5:1.5 C5:.5 B4:.5 | C5:1 E5:1 G5:1.5 E5:.5 | D5:1 B4:1 G4:.5 A4:.5 B4:1 | A4:1 B4:.5 C5:.5 D5:2 |
	E5:1 F#5:.5 G5:1.5 F#5:.5 E5:.5 | E5:1 C5:1 A4:1 C5:1 | B4:1 D5:1 A4:1 F#4:1 | G4:3 -:1 |
	E5:1.5 F#5:.5 G5:2 | F#5:1 E5:.5 D5:.5 A4:2 | D5:1.5 E5:.5 F#5:2 | E5:1 D5:.5 B4:.5 G4:2 |
	C5:1 D5:1 E5:1 G5:1 | F#5:1.5 E5:.5 D5:2 | C5:1 B4:.5 A4:.5 E5:2 | D5:2 C5:1 A4:1`;

/** The town by day: a walk through its streets. */
function town(): Score {
	let chords = harmony(TOWN_CHORDS);
	return {
		tempo: 112,
		length: 96,
		tracks: [
			{ name: "melody", instrument: FLUTE, notes: line(TOWN_MELODY), gain: 0.55 },
			{
				name: "harp",
				instrument: HARP,
				notes: figure(chords, {
					beats: 2,
					lowest: 55,
					steps: [
						[0.5, 0.4, 1, 0.6],
						[1, 0.4, 2, 0.75],
						[1.5, 0.4, 3, 0.55],
					],
				}),
				gain: 0.2,
			},
			{
				name: "bass",
				instrument: BASS,
				notes: figure(chords, {
					beats: 4,
					lowest: 40,
					steps: [
						[0, 0.9, 0, 0.9],
						[2, 0.9, 2, 0.75],
						[3.5, 0.4, 0, 0.5],
					],
				}),
				gain: 0.38,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords.slice(16), 55, 0.6), gain: 0.1 },
			{
				name: "shaker",
				instrument: SHAKER,
				notes: beat(96, 2, [
					[0.5, 0.3],
					[1, 0.7],
					[1.5, 0.35],
				]),
				gain: 0.12,
			},
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(96, 4, [
					[0, 0.6],
					[2.5, 0.35],
				]),
				gain: 0.2,
			},
		],
		effects: [{ type: "reverb", size: 0.35, mix: 0.15 }],
	};
}

/** The town at night: the same streets, hour by hour, with few lights on. */
function night(): Score {
	let chords = harmony(TOWN_CHORDS);
	return {
		tempo: 112,
		length: 96,
		tracks: [
			{ name: "melody", instrument: CELESTA, notes: rested(line(TOWN_MELODY)), gain: 0.55 },
			{
				name: "harp",
				instrument: HARP,
				notes: figure(chords, {
					beats: 4,
					lowest: 43,
					steps: [
						[0, 1.5, 0, 0.8],
						[1, 1.5, 2, 0.5],
						[2, 1.5, 3, 0.55],
					],
				}),
				gain: 0.22,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords, 55, 0.6), gain: 0.08 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.25 }],
	};
}

/** Under a roof: a music box with time between its notes. */
function indoors(): Score {
	let chords = harmony(`
		C:3 | Am:3 | F:3 | G:3 | C:3 | Em:3 | F:3 | G:3 |
		Am:3 | F:3 | C:3 | C:3 | Dm:3 | G:3 | C:3 | C:3`);
	let melody = line(`
		C5:1 D5:1 G5:1 | E5:3 | F5:1 E5:1 C5:1 | D5:3 | C5:1 D5:1 G5:1 | B5:3 | A5:1 F5:1 C5:1 | D5:3 |
		E5:3 | -:1 F5:1 A5:1 | G5:3 | -:3 | F5:1 E5:1 D5:1 | B4:3 | C5:3 | -:3`);
	return {
		tempo: 80,
		meter: [3, 4],
		length: 48,
		tracks: [
			{ name: "melody", instrument: CELESTA, notes: melody, gain: 0.55 },
			{
				name: "harp",
				instrument: HARP,
				notes: figure(chords, {
					beats: 3,
					lowest: 48,
					steps: [
						[0, 2, 0, 0.8],
						[2, 1, 2, 0.45],
					],
				}),
				gain: 0.25,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords, 55, 0.5), gain: 0.05 },
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.18 }],
	};
}

/** The dungeon: the motif in the dark, answered by silence, over a slow drum. */
function dungeon(): Score {
	let chords = harmony("D:4 | D:4 | Bb:4 | A:4 | D:4 | G:4 | Bb:4 | A:4 |".repeat(2));
	return {
		tempo: 72,
		length: 64,
		tracks: [
			{
				name: "melody",
				instrument: HORN,
				notes: line(`
					-:4 | D4:1.5 E4:.5 A4:2 | G4:1 F4:3 | -:4 | -:4 | -:2 Bb4:1 A4:1 | F4:4 | -:4 |
					-:4 | D4:1.5 E4:.5 A4:2 | G4:1 F4:1 D4:2 | C#4:4 | -:4 | -:4 | -:4 | -:4`),
				gain: 0.55,
				effects: [{ type: "lowpass", cutoff: 1300 }],
			},
			{
				name: "drone",
				instrument: DRONE,
				notes: chords.flatMap(({ at, length, pitches: [root, , fifth] }) =>
					(at % 16 === 0 && at % 32 !== 0) || at % 32 >= 28
						? []
						: [root!, fifth!].map((pitch) => ({
								at,
								length,
								pitch: above(pitch, 38),
								velocity: 0.7,
							})),
				),
				gain: 0.17,
			},
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(64, 8, [
					[0, 0.8],
					[0.75, 0.4],
				]),
				gain: 0.38,
			},
			{
				name: "drops",
				instrument: CELESTA,
				notes: line(
					`-:14 A5:1 -:1 | -:10 D6:.5 -:5.5 | -:12 E5:1 F5:1 -:2 | -:9 A5:.5 -:4 D5:.5 -:2`,
					0.6,
				),
				gain: 0.16,
				effects: [{ type: "delay", time: 0.75, feedback: 0.45, mix: 0.4 }],
			},
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
	};
}

/**
 * The fight: twice as fast as the dungeon and half as long, on the same chords, so it can rise and
 * fall over it at any moment and stay in time.
 */
function fight(): Score {
	let chords = harmony(`
		Dm:4 | Dm:4 | Dm:4 | Dm:4 | Bb:4 | Bb:4 | A:4 | A:4 |
		Dm:4 | Dm:4 | Gm:4 | Gm:4 | Bb:4 | C:4 | A:4 | A:4`);
	return {
		tempo: 144,
		length: 64,
		tracks: [
			{
				name: "melody",
				instrument: HORN,
				notes: line(`
					D4:1.5 E4:.5 A4:2 | G4:.5 F4:.5 E4:.5 F4:.5 D4:2 | D4:1.5 E4:.5 A4:1 C5:1 | A4:3 -:1 |
					Bb4:1.5 A4:.5 F4:2 | D4:1 F4:1 Bb4:2 | A4:1.5 G4:.5 E4:2 | C#4:1 E4:1 A4:2 |
					D5:1.5 C5:.5 A4:2 | F4:1 G4:1 A4:2 | Bb4:1.5 C5:.5 D5:2 | Bb4:1 A4:1 G4:2 |
					F4:1 Bb4:1 D5:2 | E5:1.5 D5:.5 C5:2 | C#5:1 E5:1 A4:2 | A4:1 G4:1 E4:1 C#4:1`),
				gain: 0.62,
			},
			{
				name: "bass",
				instrument: BASS,
				notes: figure(chords, {
					beats: 4,
					lowest: 38,
					steps: [
						[0, 0.45, 0, 0.95],
						[0.5, 0.4, 0, 0.6],
						[1, 0.45, 3, 0.75],
						[1.5, 0.4, 0, 0.6],
						[2, 0.45, 0, 0.85],
						[2.5, 0.4, 2, 0.65],
						[3, 0.45, 3, 0.75],
						[3.5, 0.4, 2, 0.65],
					],
				}),
				gain: 0.27,
			},
			{ name: "strings", instrument: STRINGS, notes: hold(chords, 57, 0.6), gain: 0.1 },
			{
				name: "drum",
				instrument: DRUM,
				notes: beat(64, 4, [
					[0, 0.95],
					[1.5, 0.6],
					[2, 0.8],
					[3.5, 0.5],
				]),
				gain: 0.32,
			},
			{
				name: "snare",
				instrument: SNARE,
				notes: beat(64, 8, [
					[1, 0.7],
					[3, 0.7],
					[5, 0.7],
					[7, 0.75],
					[7.5, 0.45],
					[7.75, 0.5],
				]),
				gain: 2.2,
			},
			{
				name: "shaker",
				instrument: SHAKER,
				notes: beat(64, 1, [
					[0, 0.5],
					[0.5, 0.35],
				]),
				gain: 0.1,
			},
		],
		effects: [{ type: "reverb", size: 0.4, mix: 0.12 }],
	};
}

/** The score of each theme, written again each time so nothing is made until it is needed. */
export const scores: Readonly<Record<Theme, () => Score>> = {
	title,
	town,
	night,
	indoors,
	dungeon,
	fight,
};

/** A theme's part alone, to hear or measure it apart from the rest. */
export function partOf(score: Score, isPart: (track: Track) => boolean): Score {
	return { ...score, tracks: score.tracks.filter(isPart) };
}

/**
 * Renders one turn of a score. What still rings after the last beat is added over the first ones, so
 * the end runs into the beginning as if the music had never stopped.
 */
export function renderLoop(score: Score): Float32Array {
	let length = Math.round(scoreBeats(score) * beatSeconds(score.tempo) * MUSIC_RATE);
	let ringing = renderScore(score, { sampleRate: MUSIC_RATE, tail: RING, limit: false });
	let turn = ringing.slice(0, length);
	for (let at = length; at < ringing.length; at++) turn[at % length]! += ringing[at]!;
	return turn;
}

/** The average level of some samples, from 0 to 1. */
export function levelOf(samples: Float32Array): number {
	let sum = 0;
	for (let sample of samples) sum += sample * sample;
	return Math.sqrt(sum / samples.length);
}

/** Renders a theme at its own loudness, with its peaks rounded off before they can clip. */
export function renderTheme(theme: Theme): Float32Array {
	let samples = renderLoop(scores[theme]());
	let gain = 10 ** (LOUDNESS[theme] / 20) / levelOf(samples);
	return samples.map((sample) => Math.tanh(sample * gain));
}
