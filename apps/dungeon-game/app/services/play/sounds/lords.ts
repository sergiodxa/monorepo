/**
 * What the lords of the elements sound like. Each has a throat and the noise of its element, and seven moments put
 * together from both, with a few notes of its own that open its call and close its fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Instrument } from "@sdxc/synth";

import type { LordSpecies } from "~/app/services/game/lords/kinds";

import type { Blip, Recipe } from "./recipe";

import { bell, burst, buzz, clang, crackle, cry, growl, rush, thump } from "./recipe";

/** What a lord is heard doing. */
type Moment = "signal" | "attack" | "call" | "roar" | "phase" | "tired" | "fall";

/** What makes the seven sounds of one lord its own. */
interface Voice {
	/** Its throat, for as long as it is heard and from where it bends, in semitones. */
	throat(decay: number, from: number, gain: number): Instrument;
	/** The pitch it speaks at. */
	pitch: number;
	/** The noise of its element, from a moment on and as strong as it is asked for. */
	element(at: number, strength: number, v: number): Blip[];
	/** Its notes, in semitones over its pitch, what plays them and the beats between them. */
	motif: { notes: ReadonlyArray<number>; gap: number; plays: Instrument };
	/** How much of the room is heard behind it. */
	room: number;
}

/** The notes of a lord one after another, in the order they are given. */
function sing(
	{ motif: { gap, plays }, pitch }: Voice,
	notes: ReadonlyArray<number>,
	{ at, slower = 1, v }: { at: number; slower?: number; v: number },
): Blip[] {
	return notes.map((note, index) => ({
		instrument: plays,
		pitch: pitch + note + v,
		at: at + index * gap * slower,
	}));
}

/** The seven sounds of a lord, by its voice. */
function voiced<Name extends LordSpecies>(
	name: Name,
	voice: Voice,
): Record<`${Name}-${Moment}`, (variant: number) => Recipe> {
	let { motif, pitch, room } = voice;
	let element = (at: number, strength: number, v: number) => voice.element(at, strength, v);
	let throat = (decay: number, from: number, gain: number) => voice.throat(decay, from, gain);
	let echo: Recipe["effects"] = [{ type: "reverb", size: room, mix: 0.28 }];
	let sounds: Record<Moment, (v: number) => Recipe> = {
		signal: (v) => ({
			blips: [{ instrument: throat(0.26, -5, 0.7), pitch: pitch + v }, ...element(0.12, 0.35, v)],
			loudness: -13,
		}),
		attack: (v) => ({
			blips: [
				...element(0, 1, v),
				{ instrument: thump(0.2, 0.7, 9), pitch: 38 + v, at: 0.05 },
				{ instrument: throat(0.16, 4, 0.45), pitch: pitch + 3 + v, at: 0.02 },
			],
			loudness: -11,
		}),
		call: (v) => ({
			blips: [
				...sing(voice, motif.notes, { at: 0, v }),
				...element(motif.gap * motif.notes.length, 0.7, v),
			],
			effects: echo,
			loudness: -10.5,
		}),
		roar: (v) => ({
			blips: [
				{ instrument: throat(0.9, -8, 1), pitch: pitch + v },
				...element(0.2, 0.8, v),
				...sing(voice, motif.notes.slice(0, 3), { at: 0.8, v }),
			],
			effects: echo,
			loudness: -10,
		}),
		phase: (v) => ({
			blips: [
				{ instrument: thump(0.4, 0.9, 11), pitch: 32 + v },
				{ instrument: throat(0.7, -12, 1), pitch: pitch + 5 + v, at: 0.12 },
				...element(0.12, 1, v),
				...element(0.62, 0.7, v + 1),
			],
			effects: echo,
			loudness: -10,
		}),
		tired: (v) => ({
			blips: [
				{ instrument: throat(0.4, 3, 0.6), pitch: pitch - 4 + v },
				{ instrument: throat(0.5, 4, 0.45), pitch: pitch - 7 + v, at: 0.6 },
				...element(0.3, 0.2, v),
			],
			loudness: -15,
		}),
		fall: (v) => ({
			blips: [
				{ instrument: throat(1.1, 9, 1), pitch: pitch - 5 + v },
				...sing(voice, [...motif.notes].reverse(), { at: 0.5, slower: 1.5, v }),
				...element(1.1, 1, v),
				{ instrument: thump(0.8, 0.9, 10), pitch: 25 + v, at: 1.2 },
				burst(1.2, 0.5, 0.7, 700, 500),
			],
			effects: echo,
			loudness: -9.5,
		}),
	};
	let entries = Object.entries(sounds).map(([moment, recipe]) => [`${name}-${moment}`, recipe]);
	return Object.fromEntries(entries) as Record<`${Name}-${Moment}`, (variant: number) => Recipe>;
}

/** The recipes, each given the number of its variant to shift by. */
export const lords = {
	...voiced("ifrit", {
		throat: (decay, from, gain) =>
			growl({ attack: 0.06, decay, gain, from, time: 0.18, cutoff: 760 }),
		pitch: 43,
		element: (at, strength, v) => [
			rush(at, { attack: 0.03, decay: 0.4, gain: strength, cutoff: 700, opens: 2600 }),
			...crackle(at + 0.1, 10, 0.5, strength * 0.6, 2400, v),
		],
		motif: { notes: [0, 1, 5, 4], gap: 0.3, plays: growl({ attack: 0.04, decay: 0.4, gain: 0.8 }) },
		room: 0.6,
	}),
	...voiced("gnome", {
		throat: (decay, from, gain) =>
			growl({ attack: 0.03, decay, gain, from, time: 0.1, cutoff: 1100 }),
		pitch: 55,
		element: (at, strength, v) => [
			burst(at, 0.35, strength, 620, 500),
			...crackle(at + 0.04, 8, 0.4, strength * 0.7, 700, v),
		],
		motif: { notes: [0, 0, 7, 3, 0], gap: 0.22, plays: thump(0.3, 0.9, 5) },
		room: 0.5,
	}),
	...voiced("sylph", {
		throat: (decay, from, gain) =>
			cry({ attack: 0.05, decay, gain, from, time: 0.2, cutoff: 2200 }),
		pitch: 76,
		element: (at, strength) => [
			rush(at, {
				attack: 0.09,
				decay: 0.4,
				gain: strength,
				cutoff: 1500,
				opens: 2800,
				resonance: 0.7,
			}),
		],
		motif: { notes: [0, 7, 12, 9, 14], gap: 0.2, plays: bell(0.6, 0.7) },
		room: 0.8,
	}),
	...voiced("undine", {
		throat: (decay, from, gain) =>
			cry({ attack: 0.08, decay, gain, from, time: 0.3, cutoff: 1100 }),
		pitch: 67,
		element: (at, strength, v) => [
			rush(at, { attack: 0.12, decay: 0.5, gain: strength, cutoff: 500, opens: 900 }),
			...[0.1, 0.22, 0.31].map((drop, index) => ({
				instrument: cry({ attack: 0.002, decay: 0.07, gain: strength * 0.5, from: -9, time: 0.04 }),
				pitch: 74 + index * 3 + v,
				at: at + drop,
			})),
		],
		motif: {
			notes: [0, 3, 7, 10, 7],
			gap: 0.28,
			plays: cry({ attack: 0.07, decay: 0.5, gain: 0.6, from: -2, time: 0.15 }),
		},
		room: 0.9,
	}),
	...voiced("jokul", {
		throat: (decay, from, gain) =>
			growl({ attack: 0.12, decay, gain, from, time: 0.3, cutoff: 480 }),
		pitch: 38,
		element: (at, strength, v) => [
			burst(at, 0.2, strength * 0.7, 1600, 900),
			...[0, 0.06, 0.14].map((shard, index) => ({
				instrument: bell(0.3, strength * 0.4),
				pitch: 88 + index * 5 + v,
				at: at + shard,
			})),
		],
		motif: {
			notes: [0, 5, 3],
			gap: 0.5,
			plays: buzz({ attack: 0.1, decay: 0.7, gain: 0.8, from: -2, time: 0.2, cutoff: 700 }),
		},
		room: 0.9,
	}),
	...voiced("raiju", {
		throat: (decay, from, gain) =>
			buzz({ attack: 0.01, decay, gain, from, time: 0.07, cutoff: 1900 }),
		pitch: 57,
		element: (at, strength, v) => [
			burst(at, 0.14, strength, 3800, 2400),
			...crackle(at + 0.02, 12, 0.3, strength * 0.8, 4200, v),
		],
		motif: {
			notes: [0, 12, 0, 13],
			gap: 0.14,
			plays: buzz({ attack: 0.005, decay: 0.2, gain: 0.8, from: 5, time: 0.04 }),
		},
		room: 0.7,
	}),
	...voiced("erebus", {
		throat: (decay, from, gain) =>
			cry({ attack: 0.2, decay, gain, from: -from, time: 0.4, cutoff: 420 }),
		pitch: 48,
		element: (at, strength) => [
			rush(at, {
				attack: 0.22,
				decay: 0.24,
				gain: strength,
				cutoff: 380,
				opens: 500,
				resonance: 0.8,
			}),
		],
		motif: { notes: [0, 6, 5, -1], gap: 0.42, plays: bell(0.9, 0.7) },
		room: 1,
	}),
	...voiced("lucero", {
		throat: (decay, from, gain) =>
			cry({ attack: 0.03, decay, gain, from: from / 2, time: 0.1, cutoff: 2600 }),
		pitch: 62,
		element: (at, strength, v) => [
			{ instrument: clang(0.24, strength * 0.7), pitch: 81 + v, at },
			{ instrument: bell(0.4, strength * 0.5), pitch: 93 + v, at: at + 0.05 },
		],
		motif: {
			notes: [0, 4, 7, 12],
			gap: 0.24,
			plays: buzz({ attack: 0.02, decay: 0.4, gain: 0.7, cutoff: 1500 }),
		},
		room: 0.8,
	}),
} satisfies Record<`${LordSpecies}-${Moment}`, (variant: number) => Recipe>;
