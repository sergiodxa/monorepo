/**
 * How the themes are written down: melodies and chords as lines of text, and the figures, held chords
 * and drum patterns made from them. Everything counts in beats, so a part fits any tempo.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Note } from "@sdxc/synth";

import { noteNumber } from "@sdxc/synth";

/** Notes written one after another as pitch and beats, with `-` for silence and `|` between bars. */
export function line(text: string, velocity = 0.8): Note[] {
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
export interface Harmony {
	at: number;
	length: number;
	pitches: number[];
}

/** Chords written one after another as a root, `m` for a minor one, and beats. */
export function harmony(text: string): Harmony[] {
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
export function above(pitch: number, lowest: number): number {
	return lowest + ((((pitch - lowest) % 12) + 12) % 12);
}

/** The chords held in one register, so each voice moves as little as it can. */
export function hold(chords: ReadonlyArray<Harmony>, lowest: number, velocity: number): Note[] {
	return chords.flatMap(({ at, length, pitches }) =>
		pitches.map((pitch) => ({ at, length, pitch: above(pitch, lowest), velocity })),
	);
}

/** One note of a figure: when, how long, which note of the chord (3 is the root an octave up). */
export type Step = readonly [at: number, length: number, voice: number, velocity: number];

/** Plays a figure over the chords again and again, from a register, for as long as each chord lasts. */
export function figure(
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
export function beat(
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
export function rested(notes: ReadonlyArray<Note>): Note[] {
	let kept = notes.filter(({ at, length }) => at % 2 === 0 || length >= 1.5);
	return kept.map((note, index) => {
		let next = kept[index + 1]?.at ?? note.at + note.length;
		return { ...note, length: Math.min(4, next - note.at) };
	});
}

/** The same chords, each lasting some times as long, for a part written at another tempo. */
export function stretch(chords: ReadonlyArray<Harmony>, times: number): Harmony[] {
	return chords.map((chord) => ({ ...chord, at: chord.at * times, length: chord.length * times }));
}

/** The same notes moved up or down by some semitones. */
export function shifted(notes: ReadonlyArray<Note>, semitones: number): Note[] {
	return notes.map((note) => ({ ...note, pitch: noteNumber(note.pitch) + semitones }));
}
