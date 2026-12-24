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

import {
	CLOCKS,
	levelOf,
	LOUDNESS,
	MUSIC_RATE,
	partOf,
	renderLoop,
	renderTheme,
	scores,
	themeNamed,
	THEMES,
} from "./music";

/** The notes each theme is written with. */
const KEYS: Readonly<Record<Theme, string>> = {
	title: "D E F# G A B C C#",
	town: "G A B C D E F#",
	night: "G A B C D E F#",
	indoors: "C D E F G A B",
	dungeon: "D E F G A Bb C C#",
	fight: "D E F G A Bb C C#",
	forest: "A B C D E F# G",
	"forest-fight": "A B C D E F# G",
	ruins: "C D Eb F G Ab Bb B",
	"ruins-fight": "C D Eb F G Ab Bb B",
	forge: "E F G A B C D",
	"forge-fight": "E F G A B C D",
	frozen: "B C# D E F# G A",
	"frozen-fight": "B C# D E F# G A",
	abyss: "Eb F Gb Ab Bb B D",
	"abyss-fight": "Eb F Gb Ab Bb B D",
	"heart-far": "D",
	"heart-near": "D",
	"heart-close": "D",
	"boss-1": "G A Bb C D Eb F F#",
	"boss-2": "G A Bb C D Eb F F#",
	"boss-3": "G A Bb C D Eb F F#",
	before: "G A Bb C D Eb F F#",
	"before-fight": "G A Bb C D Eb F F#",
	city: "F G A Bb C D E",
	ending: "D E F# G A B C#",
};

/** The themes that sound together, each set at its fullest. */
const TOGETHER: ReadonlyArray<readonly Theme[]> = [
	["dungeon", "fight", "heart-close"],
	["forest", "forest-fight", "heart-close"],
	["ruins", "ruins-fight", "heart-close"],
	["forge", "forge-fight", "heart-close"],
	["frozen", "frozen-fight", "heart-close"],
	["abyss", "abyss-fight", "heart-close"],
	["boss-1", "boss-2", "boss-3"],
	["before", "before-fight"],
];

/** Every theme once rendered, so the tests that hear the same one share the work. */
const rendered = new Map<Theme, Float32Array>();

/** The samples of a theme. */
function samplesOf(theme: Theme): Float32Array {
	let samples = rendered.get(theme) ?? renderTheme(theme);
	rendered.set(theme, samples);
	return samples;
}

/** Several themes at the same time, for as long as the longest. */
function mixOf(themes: readonly Theme[]): Float32Array {
	let parts = themes.map(samplesOf);
	let mix = new Float32Array(Math.max(...parts.map(({ length }) => length)));
	return mix.map((_, at) => parts.reduce((sum, part) => sum + part[at % part.length]!, 0));
}

/** The furthest any sample goes from silence. */
function peakOf(samples: Float32Array): number {
	return samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
}

/** Seconds a theme lasts. */
function secondsOf(theme: Theme): number {
	let score = scores[theme]();
	return scoreBeats(score) * beatSeconds(score.tempo);
}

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
		let samples = samplesOf(theme);

		expect(Math.abs(decibels(levelOf(samples)) - LOUDNESS[theme])).toBeLessThan(0.5);
		expect(peakOf(samples)).toBeLessThan(0.7);
	});

	test("goes from its end to its beginning as from any sample to the next", () => {
		let samples = samplesOf(theme);
		let steps = samples.map((sample, at) => Math.abs(sample - samples.at(at - 1)!));

		expect(steps[0]).toBeLessThan(steps.slice().sort()[Math.floor(steps.length * 0.999)]!);
	});

	test("lets the melody be heard over each other part", () => {
		if (score.tracks.length === 1) return;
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

test("the forest, the forge, the ruins and the Abyss bend that motif, and the fights go on with it", () => {
	expect(openingOf("forest")).toEqual([0, 2, 7]);
	expect(openingOf("ruins")).toEqual([0, 2, 7]);
	expect(openingOf("frozen")).toEqual([0, 2, 7]);
	expect(openingOf("forge")).toEqual([0, 1, 7]);
	expect(openingOf("abyss")).toEqual([0, 2, 7]);
	expect(openingOf("boss-1")).toEqual([0, 2, 7]);
	expect(openingOf("ending")).toEqual([0, 2, 7]);
});

test("whoever went before has the town's melody, note by note, a semitone darker at most", () => {
	let town = melodyOf(scores.town()).notes.filter(({ at }) => at < 64);
	let before = melodyOf(scores.before()).notes;

	expect(before.map(({ at, length }) => [at, length])).toEqual(
		town.map(({ at, length }) => [at, length]),
	);
	let fall = before.map(({ pitch }, at) => noteNumber(town[at]!.pitch) - noteNumber(pitch));
	expect(new Set(fall)).toEqual(new Set([0, 1]));
});

test("themes that share a clock last a whole number of turns of each other", () => {
	for (let clock of new Set(Object.values(CLOCKS))) {
		let lengths = THEMES.filter((theme) => CLOCKS[theme] === clock).map(
			(theme) => samplesOf(theme).length,
		);
		for (let length of lengths) expect(Math.max(...lengths) % length, clock).toBe(0);
	}
});

test("every stratum beats on the same seconds", () => {
	for (let theme of ["dungeon", "forest", "ruins", "forge", "frozen", "abyss"] as const) {
		let score = scores[theme]();
		let pulse = score.tracks.find(({ name }) => name === "pulse" || name === "drum")!;
		let seconds = pulse.notes.slice(0, 4).map(({ at }) => at * beatSeconds(score.tempo));
		for (let [index, second] of [0, 0.625, 20 / 3, 20 / 3 + 0.625].entries()) {
			expect(seconds[index], theme).toBeCloseTo(second, 6);
		}
	}
});

test.each(TOGETHER)("%s with all that joins it leaves room before full scale", (...themes) => {
	expect(peakOf(mixOf(themes))).toBeLessThan(0.9);
});

test("a boss is louder in each phase, and a fight than the calm before it", () => {
	let phases = [1, 2, 3].map((phase) =>
		levelOf(mixOf((["boss-1", "boss-2", "boss-3"] as const).slice(0, phase))),
	);
	expect(decibels(phases[1]!, phases[0])).toBeGreaterThan(1);
	expect(decibels(phases[2]!, phases[1])).toBeGreaterThan(1);
	for (let [theme, fight] of TOGETHER.slice(0, 6)) {
		expect(decibels(levelOf(samplesOf(fight!)), levelOf(samplesOf(theme!)))).toBeGreaterThan(3);
	}
});

test("the heart is clearer the closer it is, in its upper notes most of all", () => {
	/** How much of a sound is in what changes from one sample to the next, which is its upper part. */
	let clarity = (["heart-far", "heart-near", "heart-close"] as const).map((theme) => {
		let samples = samplesOf(theme);
		return levelOf(samples.map((sample, at) => sample - samples.at(at - 1)!));
	});
	expect(decibels(clarity[1]!, clarity[0])).toBeGreaterThan(5);
	expect(decibels(clarity[2]!, clarity[1])).toBeGreaterThan(4);
	expect(samplesOf("heart-far")).toHaveLength((20 / 3) * MUSIC_RATE);
});

test.each([
	["town", "night", 1],
	["dungeon", "fight", 2],
] as const)("%s and %s keep the same time", (one, other, turns) => {
	expect(secondsOf(one)).toBeCloseTo(secondsOf(other) * turns, 9);
});

test("only a theme of the game is found by its name", () => {
	expect(THEMES.map(themeNamed)).toEqual([...THEMES]);
	expect(["polka", "toString", "__proto__", null].map(themeNamed)).toEqual(Array(4).fill(null));
});
