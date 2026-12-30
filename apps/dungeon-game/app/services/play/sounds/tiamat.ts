/**
 * What Tiamat sounds like. Each head has a throat and the noise of its element, which make the call before its attack and
 * the attack itself, and all five together are heard when she comes out, loses a bar and is carried away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Instrument } from "@sdxc/synth";

import type { HeadSpecies } from "~/app/services/game/tiamat/kinds";

import type { Blip, Recipe } from "./recipe";

import { bell, burst, buzz, crackle, cry, growl, rush, thump } from "./recipe";

/** What sets the voice of one head apart. */
interface Voice {
	/** Its throat, for as long as it is heard and from where it bends, in semitones. */
	throat: (decay: number, from: number, gain: number) => Instrument;
	/** The pitch it speaks at. */
	pitch: number;
	/** The noise of its breath, from a moment on and as strong as it is asked for. */
	breath: (at: number, strength: number, v: number) => Blip[];
}

/** The voice of each head, from the highest throat to the lowest. */
const VOICES: Readonly<Record<HeadSpecies, Voice>> = {
	"tiamat-red": {
		throat: (decay, from, gain) =>
			growl({ attack: 0.05, decay, gain, from, time: 0.16, cutoff: 820 }),
		pitch: 41,
		breath: (at, strength, v) => [
			rush(at, { attack: 0.04, decay: 0.5, gain: strength, cutoff: 700, opens: 2400 }),
			...crackle(at + 0.1, 12, 0.6, strength * 0.6, 2400, v),
		],
	},
	"tiamat-blue": {
		throat: (decay, from, gain) =>
			cry({ attack: 0.05, decay, gain, from, time: 0.24, cutoff: 1200 }),
		pitch: 57,
		breath: (at, strength) => [
			rush(at, { attack: 0.08, decay: 0.7, gain: strength, cutoff: 520, opens: 1300 }),
			burst(at + 0.3, 0.3, strength * 0.6, 900, 400),
		],
	},
	"tiamat-white": {
		throat: (decay, from, gain) =>
			cry({ attack: 0.08, decay, gain, from, time: 0.3, cutoff: 2400 }),
		pitch: 64,
		breath: (at, strength, v) => [
			rush(at, {
				attack: 0.14,
				decay: 0.6,
				gain: strength,
				cutoff: 1700,
				opens: 2200,
				resonance: 0.7,
			}),
			...[0.18, 0.3, 0.46].map((shard, index) => ({
				instrument: bell(0.3, strength * 0.35),
				pitch: 86 + index * 4 + v,
				at: at + shard,
			})),
		],
	},
	"tiamat-black": {
		throat: (decay, from, gain) =>
			growl({ attack: 0.1, decay, gain, from, time: 0.32, cutoff: 460 }),
		pitch: 33,
		breath: (at, strength, v) => [
			rush(at, { attack: 0.1, decay: 0.24, gain: strength * 0.8, cutoff: 360, opens: 420 }),
			{ instrument: thump(0.24, strength, 9), pitch: 34 + v, at: at + 0.24 },
		],
	},
	"tiamat-green": {
		throat: (decay, from, gain) =>
			buzz({ attack: 0.03, decay, gain, from, time: 0.12, cutoff: 1300 }),
		pitch: 47,
		breath: (at, strength, v) => [
			...[0, 0.09, 0.18].map((shot, index) => burst(at + shot, 0.12, strength, 1200 + index * 300)),
			...crackle(at + 0.12, 9, 0.5, strength * 0.4, 1100, v),
		],
	},
};

/** The two sounds of a head. */
function headed<Name extends HeadSpecies>(
	name: Name,
): Record<`${Name}-signal` | `${Name}-attack`, (variant: number) => Recipe> {
	let { breath, pitch, throat } = VOICES[name];
	let signal = (v: number): Recipe => ({
		blips: [
			{ instrument: throat(0.4, -6, 0.8), pitch: pitch + v },
			{ instrument: throat(0.24, 5, 0.5), pitch: pitch + 4 + v, at: 0.42 },
		],
		loudness: -13,
	});
	let attack = (v: number): Recipe => ({
		blips: [...breath(0, 1, v), { instrument: throat(0.3, 3, 0.5), pitch: pitch + 2 + v }],
		loudness: -11,
	});
	return { [`${name}-signal`]: signal, [`${name}-attack`]: attack } as Record<
		`${Name}-signal` | `${Name}-attack`,
		(variant: number) => Recipe
	>;
}

/** Her five throats one after another, which nobody but her has at once. */
function chorus(
	v: number,
	{ apart, at, bend, decay, gain }: Record<"apart" | "at" | "bend" | "decay" | "gain", number>,
): Blip[] {
	return Object.values(VOICES).map(({ pitch, throat }, index) => ({
		instrument: throat(decay, bend, gain),
		pitch: pitch + v,
		at: at + index * apart,
	}));
}

/** The recipes, each given the number of its variant to shift by. */
export const tiamat = {
	...headed("tiamat-red"),
	...headed("tiamat-blue"),
	...headed("tiamat-white"),
	...headed("tiamat-black"),
	...headed("tiamat-green"),
	/** Her voices far away, for the heads of light of her set. */
	"light-heads": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.12, decay: 0.3, gain: 0.5, cutoff: 700, opens: 2000 }),
			...chorus(v + 7, { at: 0.04, apart: 0.05, decay: 0.3, bend: -5, gain: 0.35 }),
			{ instrument: bell(0.7, 0.4), pitch: 74 + v, at: 0.1 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -14,
	}),
	"tiamat-roar": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.7, 1, 12), pitch: 24 + v },
			rush(0.1, { attack: 0.5, decay: 0.8, gain: 0.7, cutoff: 260, opens: 900 }),
			...chorus(v, { at: 0.7, apart: 0.16, decay: 1.3, bend: -8, gain: 0.5 }),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -10,
	}),
	"tiamat-phase": (v: number): Recipe => ({
		blips: [
			burst(0, 0.8, 1, 320, 1200),
			{ instrument: thump(0.8, 1, 15), pitch: 22 + v, at: 0.1 },
			...chorus(v, { at: 0.25, apart: 0.05, decay: 1.1, bend: 8, gain: 0.5 }),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.35 }],
		loudness: -10,
	}),
	"tiamat-moves": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.3, decay: 0.5, gain: 0.8, cutoff: 300, opens: 1100 }),
			...[0, 7, 12].map((note, index) => ({
				instrument: bell(0.7, 0.4),
				pitch: 57 + note + v,
				at: 0.3 + index * 0.18,
			})),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
		loudness: -13,
	}),
	"tiamat-claws": (v: number): Recipe => ({
		blips: [
			{ instrument: growl({ attack: 0.04, decay: 0.4, gain: 0.7, from: -7 }), pitch: 36 + v },
			{ instrument: thump(0.4, 1, 11), pitch: 28 + v, at: 1.45 },
			burst(1.45, 0.3, 0.6, 700, 400),
			{ instrument: thump(0.4, 1, 11), pitch: 26 + v, at: 2.25 },
			burst(2.25, 0.3, 0.6, 620, 400),
		],
		loudness: -11,
	}),
	"tiamat-sleeps": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.05, decay: 0.8, gain: 0.7, from: 9, time: 0.6 }),
				pitch: 50 + v,
			},
			...[12, 7, 3, 0].map((note, index) => ({
				instrument: bell(0.6, 0.45),
				pitch: 62 + note + v,
				at: 0.3 + index * 0.2,
			})),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.35 }],
		loudness: -12,
	}),
	"tiamat-fall": (v: number): Recipe => ({
		blips: [
			...chorus(v - 3, { at: 0, apart: 0.22, decay: 1.4, bend: 9, gain: 0.5 }),
			{ instrument: thump(0.9, 1, 12), pitch: 22 + v, at: 1.9 },
			burst(1.9, 0.9, 0.8, 380, 600),
			...[12, 8, 5, 0].map((note, index) => ({
				instrument: bell(1, 0.4),
				pitch: 50 + note + v,
				at: 2.2 + index * 0.4,
			})),
		],
		effects: [{ type: "reverb", size: 1, mix: 0.4 }],
		loudness: -9.5,
	}),
};
