/**
 * The orchestra of the game. Themes share these voices, so a new place sounds like part of the same
 * world and only its few own instruments tell it apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Instrument } from "@sdxc/synth";

import { PRESETS } from "@sdxc/synth";

/** A wooden flute, the voice of the town. */
export const FLUTE: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.7 },
		{ waveform: "triangle", gain: 0.45, detune: 5 },
		{ waveform: "sine", gain: 0.12, octave: 1 },
	],
	envelope: { attack: 0.035, decay: 0.25, sustain: 0.75, release: 0.16 },
};

/** A horn that opens as it is blown. */
export const HORN: Instrument = {
	oscillators: [
		{ waveform: "saw", gain: 0.5 },
		{ waveform: "saw", gain: 0.4, detune: 8 },
		{ waveform: "triangle", gain: 0.4 },
	],
	envelope: { attack: 0.03, decay: 0.3, sustain: 0.7, release: 0.18 },
	filter: { type: "lowpass", cutoff: 700, envelope: 1500, tracking: 300 },
};

/** A plucked harp. */
export const HARP: Instrument = {
	oscillators: [
		{ waveform: "triangle", gain: 0.8 },
		{ waveform: "sine", gain: 0.3, octave: 1 },
	],
	envelope: { attack: 0.003, decay: 0.7, sustain: 0, release: 0.25 },
};

/** Strings that swell under the rest. */
export const STRINGS: Instrument = {
	oscillators: [
		{ waveform: "saw", gain: 0.5, detune: -6 },
		{ waveform: "saw", gain: 0.5, detune: 7 },
	],
	envelope: { attack: 0.35, decay: 0.4, sustain: 0.8, release: 0.7 },
	filter: { type: "lowpass", cutoff: 1100 },
};

/** A round bass, with enough of its upper notes for the speaker of a phone. */
export const BASS: Instrument = {
	oscillators: [
		{ waveform: "triangle", gain: 0.8 },
		{ waveform: "saw", gain: 0.25 },
	],
	envelope: { attack: 0.006, decay: 0.45, sustain: 0.35, release: 0.12 },
	filter: { type: "lowpass", cutoff: 500, envelope: 500 },
};

/** Small bells, for the night and the rooms. */
export const CELESTA: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.8 },
		{ waveform: "sine", gain: 0.18, octave: 2 },
	],
	envelope: { attack: 0.003, decay: 1.6, sustain: 0, release: 0.9 },
};

/** A deep breath of low strings, the floor of the dungeon. */
export const DRONE: Instrument = {
	oscillators: [
		{ waveform: "saw", gain: 0.5, detune: -9 },
		{ waveform: "saw", gain: 0.5, detune: 9 },
		{ waveform: "sine", gain: 0.4 },
	],
	envelope: { attack: 1.6, decay: 1, sustain: 0.7, release: 1.8 },
	filter: { type: "lowpass", cutoff: 320 },
};

/** A great drum struck far away. */
export const DRUM: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.8 },
		{ waveform: "triangle", gain: 0.3, octave: 1 },
	],
	envelope: { attack: 0.002, decay: 0.55, sustain: 0, release: 0.1 },
	sweep: { from: 9, time: 0.04 },
	fixedPitch: 38,
};

/** A field drum. */
export const SNARE: Instrument = {
	...PRESETS.snare,
	filter: { type: "bandpass", cutoff: 1700, resonance: 0.1 },
};

/** A shaker. */
export const SHAKER: Instrument = {
	...PRESETS.hat,
	envelope: { attack: 0.004, decay: 0.05, sustain: 0, release: 0.02 },
};

/** A hollow reed, the voice of the buried forest. */
export const REED: Instrument = {
	oscillators: [
		{ waveform: "square", gain: 0.5 },
		{ waveform: "sine", gain: 0.5 },
	],
	envelope: { attack: 0.05, decay: 0.3, sustain: 0.65, release: 0.2 },
	filter: { type: "lowpass", cutoff: 900, envelope: 700, tracking: 400 },
};

/** Struck wood, short and dry. */
export const MARIMBA: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.8 },
		{ waveform: "sine", gain: 0.2, octave: 2 },
	],
	envelope: { attack: 0.002, decay: 0.28, sustain: 0, release: 0.06 },
};

/** The rim of a glass, slow to start and long to leave. */
export const GLASS: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.7 },
		{ waveform: "sine", gain: 0.3, detune: 6 },
		{ waveform: "triangle", gain: 0.15, octave: 1 },
	],
	envelope: { attack: 0.12, decay: 1.2, sustain: 0.45, release: 1.1 },
};

/** Voices with no words, for what is too deep or too old to have any. */
export const CHOIR: Instrument = {
	oscillators: [
		{ waveform: "triangle", gain: 0.6, detune: -8 },
		{ waveform: "triangle", gain: 0.6, detune: 8 },
		{ waveform: "saw", gain: 0.2 },
	],
	envelope: { attack: 0.28, decay: 0.5, sustain: 0.8, release: 0.8 },
	filter: { type: "bandpass", cutoff: 800, tracking: 300 },
};

/** Brass at full breath. */
export const BRASS: Instrument = {
	oscillators: [
		{ waveform: "saw", gain: 0.6 },
		{ waveform: "saw", gain: 0.4, detune: -10 },
	],
	envelope: { attack: 0.02, decay: 0.25, sustain: 0.7, release: 0.14 },
	filter: { type: "lowpass", cutoff: 1100, envelope: 2200, tracking: 400 },
};

/** A plucked lute, brighter than the harp. */
export const LUTE: Instrument = {
	oscillators: [
		{ waveform: "saw", gain: 0.45 },
		{ waveform: "triangle", gain: 0.7 },
	],
	envelope: { attack: 0.002, decay: 0.42, sustain: 0, release: 0.12 },
	filter: { type: "lowpass", cutoff: 700, envelope: 2200 },
};

/** A hammer on an anvil, in a room of its own. */
export const ANVIL: Instrument = {
	oscillators: [
		{ waveform: "square", gain: 0.25 },
		{ waveform: "triangle", gain: 0.6, detune: 37, octave: 1 },
		{ waveform: "sine", gain: 0.5, detune: -61, octave: 2 },
	],
	envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.05 },
	filter: { type: "highpass", cutoff: 600 },
	fixedPitch: 76,
};

/** Wind through ice. */
export const WIND: Instrument = {
	oscillators: [{ waveform: "noise" }],
	envelope: { attack: 2.6, decay: 1.5, sustain: 0.4, release: 2.4 },
	filter: { type: "bandpass", cutoff: 500, resonance: 0.75, envelope: 700 },
	fixedPitch: 60,
};

/** The heart of the dungeon from far away: the thud alone, through all the rock between. */
export const HEART: Instrument = {
	oscillators: [
		{ waveform: "sine", gain: 0.8 },
		{ waveform: "triangle", gain: 0.35, octave: 1 },
	],
	envelope: { attack: 0.006, decay: 0.42, sustain: 0, release: 0.1 },
	sweep: { from: 7, time: 0.05 },
	fixedPitch: 36,
};
