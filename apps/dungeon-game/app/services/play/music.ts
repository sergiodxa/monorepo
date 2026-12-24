/**
 * The game's music, written as scores and rendered to samples that loop with no joint. Each theme lives
 * with its kind under `music/`; here is the list of them all, how loud each one is, which of them keep
 * the same time, and how a score becomes samples.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Score, Track } from "@sdxc/synth";

import { beatSeconds, renderScore, scoreBeats } from "@sdxc/synth";

import { before, beforeFight, bossFirst, bossLast, bossSecond } from "./music/bosses";
import { city, ending } from "./music/journey";
import { dungeon, fight, indoors, night, title, town } from "./music/places";
import {
	abyss,
	abyssFight,
	forest,
	forestFight,
	forge,
	forgeFight,
	frozen,
	frozenFight,
	heart,
	ruins,
	ruinsFight,
} from "./music/strata";

/** Samples per second of the music, half of the sounds', which halves what each theme keeps in memory. */
export const MUSIC_RATE = 22_050;

/** Every theme of the game. */
export const THEMES = [
	"title",
	"town",
	"night",
	"indoors",
	"dungeon",
	"fight",
	"forest",
	"forest-fight",
	"ruins",
	"ruins-fight",
	"forge",
	"forge-fight",
	"frozen",
	"frozen-fight",
	"abyss",
	"abyss-fight",
	"heart-far",
	"heart-near",
	"heart-close",
	"boss-1",
	"boss-2",
	"boss-3",
	"before",
	"before-fight",
	"city",
	"ending",
] as const;

/** A theme of the game. */
export type Theme = (typeof THEMES)[number];

/** The theme with a name that comes from outside, or null when the game has none called that. */
export function themeNamed(name: unknown): Theme | null {
	return THEMES.find((theme) => theme === name) ?? null;
}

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
	forest: -26,
	"forest-fight": -22,
	ruins: -26,
	"ruins-fight": -22,
	forge: -26,
	"forge-fight": -22,
	frozen: -26,
	"frozen-fight": -22,
	abyss: -26,
	"abyss-fight": -22,
	"heart-far": -36,
	"heart-near": -31,
	"heart-close": -27,
	"boss-1": -22,
	"boss-2": -26,
	"boss-3": -24,
	before: -24,
	"before-fight": -23,
	city: -22,
	ending: -20,
};

/**
 * The themes that share a clock. They last the same or a whole part of it, so one can come in over
 * another, or take its place, on the same beat.
 */
export const CLOCKS: Readonly<Record<Theme, string>> = {
	title: "title",
	town: "town",
	night: "town",
	indoors: "indoors",
	dungeon: "dungeon",
	fight: "dungeon",
	forest: "dungeon",
	"forest-fight": "dungeon",
	ruins: "dungeon",
	"ruins-fight": "dungeon",
	forge: "dungeon",
	"forge-fight": "dungeon",
	frozen: "dungeon",
	"frozen-fight": "dungeon",
	abyss: "dungeon",
	"abyss-fight": "dungeon",
	"heart-far": "dungeon",
	"heart-near": "dungeon",
	"heart-close": "dungeon",
	"boss-1": "boss",
	"boss-2": "boss",
	"boss-3": "boss",
	before: "before",
	"before-fight": "before",
	city: "city",
	ending: "ending",
};

/** Seconds of echo after the last beat, which sound over the first ones as the theme starts again. */
const RING = 6;

/** The score of each theme, written again each time so nothing is made until it is needed. */
export const scores: Readonly<Record<Theme, () => Score>> = {
	title,
	town,
	night,
	indoors,
	dungeon,
	fight,
	forest,
	"forest-fight": forestFight,
	ruins,
	"ruins-fight": ruinsFight,
	forge,
	"forge-fight": forgeFight,
	frozen,
	"frozen-fight": frozenFight,
	abyss,
	"abyss-fight": abyssFight,
	"heart-far": () => heart("far"),
	"heart-near": () => heart("near"),
	"heart-close": () => heart("close"),
	"boss-1": bossFirst,
	"boss-2": bossSecond,
	"boss-3": bossLast,
	before,
	"before-fight": beforeFight,
	city,
	ending,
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
