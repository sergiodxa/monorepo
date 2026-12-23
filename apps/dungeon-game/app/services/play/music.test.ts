/**
 * What can be heard of a theme can be measured: it loops with no joint, stays in its key and under the
 * sounds, and nothing covers its melody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Score, Track } from "@sdxc/synth";

import { beatSeconds, noteNumber, scoreBeats } from "@sdxc/synth";
import { describe, expect, test } from "vitest";

import type { Theme } from "./music";

import { levelOf, LOUDNESS, partOf, renderLoop, renderTheme, scores, THEMES } from "./music";

/** The notes each theme is written with. */
const KEYS: Readonly<Record<Theme, string>> = {
	title: "D E F# G A B C C#",
	town: "G A B C D E F#",
	night: "G A B C D E F#",
	indoors: "C D E F G A B",
	dungeon: "D E F G A Bb C C#",
	fight: "D E F G A Bb C C#",
};

/** Decibels between two levels. */
function decibels(level: number, against = 1): number {
	return 20 * Math.log10(level / against);
}

/** The melody of a score. */
function melodyOf({ tracks }: Score): Track {
	return tracks.find(({ name }) => name === "melody")!;
}

/** How far each note of a melody's opening is from its first one, in semitones and in beats. */
function openingOf(theme: Theme): number[] {
	let notes = melodyOf(scores[theme]()).notes.slice(0, 3);
	return notes.map(({ pitch }) => noteNumber(pitch) - noteNumber(notes[0]!.pitch));
}

describe.each(THEMES)("%s", (theme) => {
	let score = scores[theme]();

	test("stays in its key", () => {
		let key = new Set(KEYS[theme].split(" ").map((name) => noteNumber(`${name}4`) % 12));
		let notes = score.tracks
			.filter(({ instrument }) => instrument.fixedPitch === undefined)
			.flatMap((track) => track.notes);

		expect(notes.filter(({ pitch }) => !key.has(noteNumber(pitch) % 12))).toEqual([]);
	});

	test("fits every part in its length", () => {
		for (let { name, notes } of score.tracks) {
			let end = Math.max(...notes.map(({ at, length }) => at + length));
			expect(end, name).toBeLessThanOrEqual(scoreBeats(score));
		}
	});

	test("is as loud as it should be and never clips", () => {
		let samples = renderTheme(theme);

		expect(Math.abs(decibels(levelOf(samples)) - LOUDNESS[theme])).toBeLessThan(0.5);
		expect(samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0)).toBeLessThan(0.7);
	});

	test("goes from its end to its beginning as from any sample to the next", () => {
		let samples = renderTheme(theme);
		let steps = samples.map((sample, at) => Math.abs(sample - samples.at(at - 1)!));

		expect(steps[0]).toBeLessThan(steps.slice().sort()[Math.floor(steps.length * 0.999)]!);
	});

	test("lets the melody be heard over each other part", () => {
		let melody = levelOf(renderLoop(partOf(score, ({ name }) => name === "melody")));
		for (let { name } of score.tracks) {
			if (name === "melody") continue;
			let part = levelOf(renderLoop(partOf(score, (track) => track.name === name)));
			expect(decibels(part, melody), name).toBeLessThan(-3);
		}
	});
});

test("the title, the town and the dungeon open with the same motif", () => {
	expect(openingOf("title")).toEqual([0, 2, 7]);
	expect(openingOf("town")).toEqual([0, 2, 7]);
	expect(openingOf("dungeon")).toEqual([0, 2, 7]);
});

test.each([
	["town", "night", 1],
	["dungeon", "fight", 2],
] as const)("%s and %s keep the same time", (one, other, turns) => {
	let [long, short] = [scores[one](), scores[other]()].map(
		(score) => scoreBeats(score) * beatSeconds(score.tempo),
	);

	expect(long).toBeCloseTo(short! * turns, 9);
});
