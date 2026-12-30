/**
 * What a place sounds like while nothing happens: air, leaves, water, fire. Each one is noise shaped by
 * the instruments of the game and rendered to a few seconds that join their own beginning, so it can
 * go on for hours. The styles of floors share them, each at a speed and a level of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Instrument, Track } from "@sdxc/synth";

import { renderScore, seededRandom, seedFrom } from "@sdxc/synth";

import { noise } from "../sounds/recipe";

/** Samples per second of a bed, half of the sounds', which halves what each one keeps in memory. */
export const BED_RATE = 22_050;

/** Seconds a bed lasts, and seconds its end takes to become its beginning. */
export const TURN = { lasts: 14, joins: 2 } as const;

/** Every bed. */
export const BEDS = ["cave", "wind", "leaves", "water", "surge", "fire", "works"] as const;

/** A bed of sound. */
export type Bed = (typeof BEDS)[number];

/** The average level of every bed, from 0 to 1; each place says how far under it the bed sounds. */
export const BED_LEVEL = 0.1;

/** Beats a minute that make a beat last one second, so a bed is written in seconds. */
const SECONDS = 60;

/** Everything a bed is rendered for: its turn and the part that joins it to the next. */
const WHOLE = TURN.lasts + TURN.joins;

/** Air that never stops, shaped by a filter. */
function breath(filter: Instrument["filter"], gain: number): Track {
	return {
		instrument: {
			oscillators: [{ waveform: "noise" }],
			envelope: { attack: 0.01, decay: 0, sustain: 1, release: 0.01 },
			...(filter === undefined ? {} : { filter }),
		},
		notes: [{ at: 0, length: WHOLE, pitch: 60 }],
		gain,
	};
}

/** Many small sounds spread by chance over a bed, each made from three draws of its own. */
function strewn(
	bed: Bed,
	count: number,
	make: (one: number, two: number, three: number) => { instrument: Instrument; pitch?: number },
): Track[] {
	let random = seededRandom(seedFrom(bed));
	return Array.from({ length: count }, () => {
		let at = random() * (WHOLE - 1);
		let { instrument, pitch = 60 } = make(random(), random(), random());
		return { instrument, notes: [{ at, length: 1, pitch }] };
	});
}

/** What each bed is made of. */
const TRACKS: Readonly<Record<Bed, () => Track[]>> = {
	/** Still air between walls of stone. */
	cave: () => [
		breath({ type: "bandpass", cutoff: 210, resonance: 0.45 }, 1),
		breath({ type: "bandpass", cutoff: 520, resonance: 0.6 }, 0.22),
	],
	/** Air on the move, with no whistle in it: a whistle is the warning of a gust. */
	wind: () => [
		breath({ type: "bandpass", cutoff: 380, resonance: 0.35 }, 1),
		breath({ type: "bandpass", cutoff: 900, resonance: 0.2 }, 0.3),
		...strewn("wind", 9, (one, two, three) => ({
			instrument: noise(0.5 + one * 0.5, 0.9 + two, 0.8, {
				type: "bandpass",
				cutoff: 420 + three * 420,
				resonance: 0.45,
			}),
		})),
	],
	leaves: () => [
		breath({ type: "bandpass", cutoff: 2600, resonance: 0 }, 0.25),
		...strewn("leaves", 110, (one, two, three) => ({
			instrument: noise(0.05 + one * 0.2, 0.12 + two * 0.4, 0.15 + three * 0.45, {
				type: "bandpass",
				cutoff: 1500 + two * 2200,
				resonance: 0.1,
			}),
		})),
	],
	/** Shallow water that never lies still: small round drops of tone over a soft wash. */
	water: () => [
		breath({ type: "bandpass", cutoff: 620, resonance: 0.1 }, 0.3),
		...strewn("water", 260, (one, two, three) => ({
			instrument: {
				oscillators: [{ waveform: "sine" }],
				envelope: { attack: 0.012, decay: 0.04 + one * 0.09, sustain: 0, release: 0.02 },
				sweep: { from: -3 - two * 5, time: 0.05 },
				gain: 0.06 + three * 0.16,
			},
			pitch: 62 + Math.floor(two * 25),
		})),
	],
	/** The sea from below: slow swells with the top of them gone. */
	surge: () => [
		breath({ type: "lowpass", cutoff: 260 }, 0.5),
		...strewn("surge", 12, (one, two, three) => ({
			instrument: noise(0.9 + one, 1.4 + two, 1, { type: "lowpass", cutoff: 300 + three * 420 }),
		})),
	],
	fire: () => [
		breath({ type: "lowpass", cutoff: 240 }, 0.7),
		breath({ type: "bandpass", cutoff: 700, resonance: 0 }, 0.12),
		...strewn("fire", 260, (one, two, three) => ({
			instrument: noise(0.001, 0.008 + one * 0.03, 0.08 + three ** 2 * 0.3, {
				type: "bandpass",
				cutoff: 900 + two * 2400,
				resonance: 0.2,
			}),
		})),
	],
	/** Gears behind the walls: dull taps close together, never in step. */
	works: () => [
		breath({ type: "bandpass", cutoff: 300, resonance: 0.2 }, 0.8),
		...strewn("works", 170, (one, two, three) => ({
			instrument: noise(0.004, 0.04 + one * 0.06, 0.2 + three * 0.3, {
				type: "bandpass",
				cutoff: 420 + two * 900,
				resonance: 0.6,
			}),
		})),
	],
};

/** The bed with a name that comes from outside, or null when the game has none called that. */
export function bedNamed(name: unknown): Bed | null {
	return BEDS.find((bed) => bed === name) ?? null;
}

/**
 * Renders one turn of a bed at {@link BED_LEVEL}. Its end fades into the sound its beginning grows out
 * of, both at the power of a whole one, so the join is as loud as the rest.
 */
export function renderBed(bed: Bed): Float32Array {
	let score = { tempo: SECONDS, seed: seedFrom(bed), length: WHOLE, tracks: TRACKS[bed]() };
	let whole = renderScore(score, { sampleRate: BED_RATE, limit: false });
	let length = TURN.lasts * BED_RATE;
	let joins = TURN.joins * BED_RATE;
	let turn = whole.slice(0, length);
	for (let at = 0; at < joins; at++) {
		let way = (at / joins) * (Math.PI / 2);
		turn[at] = turn[at]! * Math.sin(way) + whole[length + at]! * Math.cos(way);
	}
	let power = turn.reduce((sum, sample) => sum + sample * sample, 0) / length;
	let gain = BED_LEVEL / Math.sqrt(power);
	return turn.map((sample) => sample * gain);
}
