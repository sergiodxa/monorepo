/**
 * The sounds of the spells of war, each when it leaves the hand, on its way and where it lands. War is drums, a
 * horn, and voices under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip, Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

/** A stroke on a large drum, with the skin it shakes. */
function drum(at: number, pitch: number, gain: number): Blip[] {
	return [{ instrument: thump(0.26, gain, 14), pitch, at }, burst(at, 0.07, gain * 0.5, 700, 900)];
}

/** A note of a horn, a voice with a fifth over it. */
function horn(at: number, pitch: number, decay: number, gain: number): Blip[] {
	let blow = { attack: 0.05, decay, cutoff: 700, from: -2, time: 0.07 };
	return [
		{ instrument: cry({ ...blow, gain }), pitch, at },
		{ instrument: cry({ ...blow, gain: gain * 0.6 }), pitch: pitch + 7, at },
		{
			instrument: growl({ attack: 0.04, decay: decay * 0.8, gain: gain * 0.35 }),
			pitch: pitch - 12,
			at,
		},
	];
}

/** Cloth that opens in the air. */
function cloth(at: number, gain: number, v: number): Blip[] {
	return [0, 0.09, 0.2].map((later, index) =>
		burst(at + later, 0.06, gain * (1 - index * 0.25), 1100 + v * 60 - index * 150, 900),
	);
}

/** The recipes of the spells of war, each given the number of its variant to shift by. */
export const war = {
	"battle-cry-cast": (v: number): Recipe => ({
		blips: [
			...drum(0, 38 + v, 0.9),
			{
				instrument: growl({ attack: 0.04, decay: 0.5, gain: 0.7, from: -6, time: 0.12 }),
				pitch: 50 + v,
				at: 0.02,
			},
			{
				instrument: cry({
					attack: 0.04,
					decay: 0.45,
					gain: 0.5,
					cutoff: 1500,
					from: -5,
					time: 0.12,
				}),
				pitch: 62 + v,
				at: 0.02,
			},
			{
				instrument: cry({
					attack: 0.05,
					decay: 0.4,
					gain: 0.35,
					cutoff: 1300,
					from: -7,
					time: 0.14,
				}),
				pitch: 57 + v,
				at: 0.04,
			},
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -11,
	}),
	"battle-cry-flight": (v: number): Recipe => ({
		blips: [{ instrument: thump(0.16, 0.5, 8), pitch: 36 + v }],
		loudness: -21,
	}),
	"battle-cry-impact": (v: number): Recipe => ({
		blips: [
			...drum(0, 34 + v, 0.9),
			rush(0, { attack: 0.02, decay: 0.3, gain: 0.6, cutoff: 700, opens: 1600 }),
		],
		loudness: -13,
	}),
	"banner-cast": (v: number): Recipe => ({
		blips: [...cloth(0, 0.6, v), ...horn(0.05, 55 + v, 0.3, 0.45), ...horn(0.3, 60 + v, 0.6, 0.5)],
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -12,
	}),
	"banner-flight": (v: number): Recipe => ({
		blips: [...cloth(0, 0.5, v)],
		loudness: -22,
	}),
	"banner-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.9, 16), pitch: 38 + v },
			{ instrument: clang(0.14, 0.3), pitch: 60 + v },
			burst(0, 0.14, 0.6, 800, 1600),
			...cloth(0.06, 0.4, v),
		],
		loudness: -12,
	}),
	"terror-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.35, decay: 0.8, gain: 0.7, from: 5, time: 0.7 }),
				pitch: 34 + v,
			},
			{
				instrument: cry({ attack: 0.3, decay: 0.7, gain: 0.35, cutoff: 1800, from: -9, time: 0.5 }),
				pitch: 73 + v,
			},
			{
				instrument: cry({ attack: 0.3, decay: 0.7, gain: 0.3, cutoff: 1800, from: -9, time: 0.5 }),
				pitch: 79 + v,
				at: 0.05,
			},
			...drum(0.35, 31 + v, 0.8),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -10,
	}),
	"terror-flight": (v: number): Recipe => ({
		blips: [rush(0, { attack: 0.2, decay: 0.3, gain: 0.5, cutoff: 420 + v * 30, opens: 500 })],
		loudness: -21,
	}),
	"terror-impact": (v: number): Recipe => ({
		blips: [
			...drum(0, 30 + v, 1),
			{
				instrument: growl({ attack: 0.02, decay: 0.6, gain: 0.6, from: 4, time: 0.4 }),
				pitch: 38 + v,
			},
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.45,
					gain: 0.35,
					cutoff: 2000,
					from: 7,
					time: 0.3,
				}),
				pitch: 70 + v,
				at: 0.03,
			},
		],
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -11,
	}),
	"standard-bearer-cast": (v: number): Recipe => ({
		blips: [
			...drum(0, 36 + v, 0.7),
			...drum(0.22, 36 + v, 0.6),
			...drum(0.44, 38 + v, 0.8),
			...horn(0.1, 53 + v, 0.35, 0.4),
			...horn(0.42, 57 + v, 0.35, 0.45),
			...horn(0.74, 60 + v, 0.9, 0.55),
			{ instrument: bell(0.9, 0.2), pitch: 84 + v, at: 0.76 },
			...cloth(0.7, 0.45, v),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -10,
	}),
	"standard-bearer-flight": (v: number): Recipe => ({
		blips: [...cloth(0, 0.5, v), { instrument: thump(0.1, 0.3, 8), pitch: 44 + v }],
		loudness: -20,
	}),
	"standard-bearer-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.12, 0.8, 14), pitch: 42 + v },
			{ instrument: clang(0.14, 0.35), pitch: 66 + v },
			...crackle(0.02, 4, 0.12, 0.3, 1500, v),
		],
		loudness: -13,
	}),
} as const;
