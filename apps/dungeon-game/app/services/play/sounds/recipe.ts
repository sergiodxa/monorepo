/**
 * What sounds are made of: puffs of noise, thumps, metal, bells and throats. Every sound of the game
 * is a few of these one after another, so the whole game sounds made of the same stuff.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Effect, Instrument } from "@sdxc/synth";

/** An instrument playing one note. */
export interface Blip {
	instrument: Instrument;
	pitch: number;
	/** When it starts, in beats of half a second. */
	at?: number;
	gain?: number;
	/** How long it is held, in beats; long enough for its envelope to fade when missing. */
	length?: number;
}

/** A sound: its notes and what they pass through. */
export interface Recipe {
	blips: Blip[];
	effects?: Effect[];
	/**
	 * How loud its loudest moment is, in decibels under full scale. A sound that names it is brought to
	 * that level whatever its parts add up to; one that leaves it out keeps the level of its parts.
	 */
	loudness?: number;
}

/** An envelope that strikes and fades, with nothing held. */
export function strike(attack: number, decay: number): Instrument["envelope"] {
	return { attack, decay, sustain: 0, release: 0.03 };
}

/** A puff of noise, the base of steps, cuts and impacts. */
export function noise(
	attack: number,
	decay: number,
	gain: number,
	filter?: Instrument["filter"],
): Instrument {
	return {
		oscillators: [{ waveform: "noise" }],
		envelope: strike(attack, decay),
		gain,
		...(filter === undefined ? {} : { filter }),
	};
}

/** A soft bell. */
export function bell(decay: number, gain: number): Instrument {
	return {
		oscillators: [
			{ waveform: "sine", gain: 0.7 },
			{ waveform: "triangle", gain: 0.25, octave: 1 },
		],
		envelope: strike(0.002, decay),
		gain,
	};
}

/** A tone that drops as it starts, which gives weight to a hit. */
export function thump(decay: number, gain: number, from: number): Instrument {
	return {
		oscillators: [{ waveform: "square", gain: 0.5 }, { waveform: "sine" }],
		envelope: strike(0.001, decay),
		sweep: { from, time: 0.035 },
		gain,
	};
}

/** Metal against metal. */
export function clang(decay: number, gain: number): Instrument {
	return {
		oscillators: [
			{ waveform: "square", gain: 0.3 },
			{ waveform: "triangle", gain: 0.6, detune: 37, octave: 1 },
			{ waveform: "sine", gain: 0.5, detune: -61, octave: 2 },
		],
		envelope: strike(0.001, decay),
		filter: { type: "highpass", cutoff: 500 },
		gain,
	};
}

/** Bells one after another. */
export function chime(pitches: number[], gap: number, decay: number, gain: number): Blip[] {
	return pitches.map((pitch, index) => ({ instrument: bell(decay, gain), pitch, at: index * gap }));
}

/** A rush of air, the base of a swing, a flame or a leap. */
export function rush(
	at: number,
	{
		attack,
		cutoff,
		decay,
		gain,
		opens = 0,
		resonance = 0.4,
	}: {
		attack: number;
		decay: number;
		gain: number;
		cutoff: number;
		/** Hertz its filter opens at its loudest. */
		opens?: number;
		resonance?: number;
	},
): Blip {
	return {
		instrument: noise(attack, decay, gain, {
			type: "bandpass",
			cutoff,
			resonance,
			envelope: opens,
		}),
		pitch: 60,
		at,
	};
}

/** Something that falls or breaks: a dull burst with no pitch. */
export function burst(at: number, decay: number, gain: number, cutoff: number, opens = 0): Blip {
	return {
		instrument: noise(0.001, decay, gain, { type: "lowpass", cutoff, envelope: opens }),
		pitch: 60,
		at,
	};
}

/** Many small cracks, spread unevenly so they never fall into a rhythm. */
export function crackle(
	at: number,
	count: number,
	spread: number,
	gain: number,
	cutoff: number,
	v: number,
): Blip[] {
	return Array.from({ length: count }, (_, index) => ({
		instrument: noise(0.001, 0.02 + ((index * 7 + v) % 4) * 0.008, gain, {
			type: "bandpass" as const,
			cutoff: cutoff * (0.7 + ((index * 5 + v * 3) % 7) * 0.12),
		}),
		pitch: 60,
		at: at + spread * ((index + ((index * 11 + v * 5) % 7) / 9) / count),
	}));
}

/** How a throat moves: up to its loudest, away, and how many semitones off its pitch it starts. */
interface Throat {
	attack: number;
	decay: number;
	gain: number;
	/** Semitones over the pitch it starts from; negative rises to it. */
	from?: number;
	/** Seconds it takes to come most of the way. */
	time?: number;
	cutoff?: number;
}

/** A large throat: rough, low and full of breath. */
export function growl({
	attack,
	cutoff = 420,
	decay,
	from = 0,
	gain,
	time = 0.2,
}: Throat): Instrument {
	return {
		oscillators: [
			{ waveform: "saw", gain: 0.6, detune: -34 },
			{ waveform: "saw", gain: 0.6, detune: 41 },
			{ waveform: "square", gain: 0.3, octave: -1 },
			{ waveform: "noise", gain: 0.35 },
		],
		envelope: strike(attack, decay),
		filter: { type: "lowpass", cutoff, resonance: 0.35, envelope: cutoff * 3 },
		sweep: { from, time },
		gain,
	};
}

/** A small throat, or a voice: thin, clear and quick to bend. */
export function cry({
	attack,
	cutoff = 1400,
	decay,
	from = 0,
	gain,
	time = 0.08,
}: Throat): Instrument {
	return {
		oscillators: [
			{ waveform: "triangle", gain: 0.7 },
			{ waveform: "square", gain: 0.25, detune: 12 },
		],
		envelope: strike(attack, decay),
		filter: { type: "lowpass", cutoff, envelope: cutoff },
		sweep: { from, time },
		gain,
	};
}

/** The buzz of electricity or of wings. */
export function buzz({
	attack,
	cutoff = 1800,
	decay,
	from = 0,
	gain,
	time = 0.05,
}: Throat): Instrument {
	return {
		oscillators: [
			{ waveform: "saw", gain: 0.6 },
			{ waveform: "square", gain: 0.5, detune: 70 },
		],
		envelope: strike(attack, decay),
		filter: { type: "bandpass", cutoff, resonance: 0.3, envelope: cutoff },
		sweep: { from, time },
		gain,
	};
}
