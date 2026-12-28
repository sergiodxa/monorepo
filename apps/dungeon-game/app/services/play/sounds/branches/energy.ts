/**
 * The sounds of the spells of energy, each when it leaves the hand, on its way and where it lands. Energy is a hum
 * that bends up, with a glass note over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, buzz, chime, cry, growl, rush, thump } from "../recipe";

import { after } from "./gestures";

/** The recipes of the spells of energy, each given the number of its variant to shift by. */
export const energy = {
	"energy-orb-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.004,
					decay: 0.2,
					gain: 0.45,
					from: -14,
					time: 0.09,
					cutoff: 2200,
				}),
				pitch: 71 + v,
			},
			{
				instrument: cry({
					attack: 0.004,
					decay: 0.16,
					gain: 0.25,
					from: -9,
					time: 0.06,
					cutoff: 3000,
				}),
				pitch: 78 + v,
				at: 0.06,
			},
			rush(0, { attack: 0.01, decay: 0.12, gain: 0.25, cutoff: 1800, opens: 1600 }),
		],
		loudness: -14,
	}),
	"energy-orb-flight": (v: number): Recipe => ({
		blips: [0, 0.22, 0.44].map((at) => ({
			instrument: cry({ attack: 0.05, decay: 0.16, gain: 0.2, from: -3, time: 0.1, cutoff: 1500 }),
			pitch: 66 + v,
			at,
		})),
		loudness: -22,
	}),
	"energy-orb-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.1, 0.7, 14), pitch: 50 + v },
			burst(0, 0.05, 0.4, 3000, 1600),
			{
				instrument: cry({
					attack: 0.002,
					decay: 0.2,
					gain: 0.35,
					from: 10,
					time: 0.07,
					cutoff: 2600,
				}),
				pitch: 74 + v,
			},
		],
		loudness: -12,
	}),
	"energy-beam-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.02,
					decay: 0.3,
					gain: 0.4,
					from: -12,
					time: 0.1,
					cutoff: 700,
				}),
				pitch: 47 + v,
			},
			{
				instrument: cry({
					attack: 0.01,
					decay: 0.3,
					gain: 0.35,
					from: -12,
					time: 0.12,
					cutoff: 2600,
				}),
				pitch: 71 + v,
			},
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.4, cutoff: 1600, opens: 2400 }),
		],
		loudness: -12.5,
	}),
	"energy-beam-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: buzz({ attack: 0.12, decay: 0.8, gain: 0.3, cutoff: 700 }), pitch: 47 + v },
			{ instrument: cry({ attack: 0.12, decay: 0.8, gain: 0.3, cutoff: 1500 }), pitch: 59 + v },
			{ instrument: cry({ attack: 0.12, decay: 0.8, gain: 0.2, cutoff: 1800 }), pitch: 66 + v },
			rush(0, { attack: 0.12, decay: 0.7, gain: 0.25, cutoff: 1500, opens: 700 }),
		],
		loudness: -18,
	}),
	"energy-beam-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.05, 0.5, 2600, 1400),
			{ instrument: thump(0.06, 0.45, 9), pitch: 52 + v },
			{
				instrument: cry({
					attack: 0.002,
					decay: 0.09,
					gain: 0.3,
					from: 6,
					time: 0.04,
					cutoff: 2600,
				}),
				pitch: 78 + v,
			},
		],
		loudness: -14,
	}),
	"overflow-cast": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.7,
					gain: 0.45,
					from: -14,
					time: 0.25,
					cutoff: 460,
				}),
				pitch: 40 + v,
			},
			{
				instrument: cry({
					attack: 0.05,
					decay: 0.6,
					gain: 0.3,
					from: -19,
					time: 0.22,
					cutoff: 1800,
				}),
				pitch: 71 + v,
			},
			rush(0, { attack: 0.1, decay: 0.5, gain: 0.5, cutoff: 900, opens: 3000 }),
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.3 }],
		loudness: -10.5,
	}),
	"overflow-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.3, decay: 0.3, gain: 0.3, from: -12, time: 0.4, cutoff: 1500 }),
				pitch: 64 + v,
			},
			rush(0, { attack: 0.4, decay: 0.15, gain: 0.3, cutoff: 900, opens: 2000 }),
		],
		loudness: -18,
	}),
	"overflow-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.42, 1, 22), pitch: 34 + v },
			burst(0, 0.32, 0.8, 1200, 3400),
			{
				instrument: cry({
					attack: 0.004,
					decay: 0.5,
					gain: 0.35,
					from: 16,
					time: 0.2,
					cutoff: 2200,
				}),
				pitch: 59 + v,
			},
			...after(0.05, chime([71 + v, 78 + v, 83 + v], 0.05, 0.7, 0.22)),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -8.8,
	}),
	"energy-spirit-cast": (v: number): Recipe => ({
		blips: [
			...[47, 54, 59, 66].map((pitch, index) => ({
				instrument: cry({ attack: 0.3, decay: 0.8, gain: 0.28, from: -5, time: 0.3, cutoff: 1500 }),
				pitch: pitch + v,
				at: index * 0.2,
			})),
			rush(0.2, { attack: 0.5, decay: 0.5, gain: 0.35, cutoff: 1200, opens: 3000 }),
			{ instrument: thump(0.3, 0.6, 16), pitch: 42 + v, at: 1 },
			...after(1, chime([78 + v, 83 + v, 90 + v], 0.08, 0.8, 0.26)),
		],
		effects: [{ type: "reverb", size: 0.85, mix: 0.4 }],
		loudness: -10,
	}),
	"energy-spirit-flight": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.003,
					decay: 0.12,
					gain: 0.4,
					from: 9,
					time: 0.07,
					cutoff: 2400,
				}),
				pitch: 76 + v,
			},
			rush(0, { attack: 0.01, decay: 0.08, gain: 0.25, cutoff: 2200, opens: -600 }),
		],
		loudness: -19,
	}),
	"energy-spirit-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.07, 0.5, 10), pitch: 54 + v },
			burst(0, 0.05, 0.35, 3200, 1200),
			...chime([83 + v, 90 + v], 0.03, 0.2, 0.25),
		],
		loudness: -13.5,
	}),
} as const;
