/**
 * The sounds of the spells of light, each when it leaves the hand, on its way and where it lands. Light is a bell;
 * the rank only makes it larger and longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

import { burst, chime, cry, rush, thump } from "../recipe";

/** The recipes of the spells of light, each given the number of its variant to shift by. */
export const light = {
	"ray-of-light-cast": (v: number): Recipe => ({
		blips: [
			...chime([81 + v, 88 + v], 0.03, 0.2, 0.45),
			{
				instrument: cry({ attack: 0.002, decay: 0.16, gain: 0.3, from: 12, time: 0.08 }),
				pitch: 76 + v,
			},
		],
		loudness: -14,
	}),
	"ray-of-light-flight": (v: number): Recipe => ({
		blips: [
			{ instrument: cry({ attack: 0.04, decay: 0.3, gain: 0.2, cutoff: 3600 }), pitch: 93 + v },
			{ instrument: cry({ attack: 0.04, decay: 0.3, gain: 0.12, cutoff: 3600 }), pitch: 100 + v },
		],
		loudness: -21,
	}),
	"ray-of-light-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.03, 0.5, 5200, 1800),
			...chime([88 + v, 95 + v, 100 + v], 0.03, 0.24, 0.35),
			{ instrument: thump(0.07, 0.35, 10), pitch: 54 + v },
		],
		loudness: -12,
	}),
	"sanctuary-cast": (v: number): Recipe => ({
		blips: [
			...chime(
				[64, 71, 76, 83].map((pitch) => pitch + v),
				0.1,
				0.8,
				0.3,
			),
			rush(0, { attack: 0.3, decay: 0.3, gain: 0.3, cutoff: 1800, opens: 2600 }),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -11.5,
	}),
	"sanctuary-flight": (v: number): Recipe => ({
		blips: [64, 71, 76].map((pitch, index) => ({
			instrument: cry({ attack: 0.6, decay: 1, gain: 0.22, cutoff: 1400 }),
			pitch: pitch + v,
			at: index * 0.25,
		})),
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -20,
	}),
	"sanctuary-impact": (v: number): Recipe => ({
		blips: chime([83 + v, 90 + v], 0.05, 0.3, 0.4),
		loudness: -14,
	}),
	"healing-cast": (v: number): Recipe => ({
		blips: [
			...chime(
				[60, 64, 67, 72, 76, 79, 84].map((pitch) => pitch + v),
				0.07,
				1,
				0.3,
			),
			rush(0, { attack: 0.05, decay: 0.7, gain: 0.5, cutoff: 1500, opens: 3400 }),
		],
		effects: [{ type: "reverb", size: 0.95, mix: 0.45 }],
		loudness: -9.5,
	}),
	"healing-flight": (v: number): Recipe => ({
		blips: chime([72 + v, 79 + v, 84 + v], 0.2, 0.6, 0.25),
		effects: [{ type: "reverb", size: 0.8, mix: 0.4 }],
		loudness: -19,
	}),
	"healing-impact": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 0.8, 12), pitch: 41 + v },
			burst(0, 0.35, 0.6, 2400, 3200),
			...chime([76 + v, 83 + v, 88 + v], 0.05, 0.9, 0.35),
		],
		effects: [{ type: "reverb", size: 0.9, mix: 0.4 }],
		loudness: -9,
	}),
	"light-elemental-cast": (v: number): Recipe => ({
		blips: [
			...[57, 64, 69].map((pitch, index) => ({
				instrument: cry({ attack: 0.5, decay: 0.9, gain: 0.24, cutoff: 1800 }),
				pitch: pitch + v,
				at: index * 0.2,
			})),
			...chime([81 + v, 85 + v, 88 + v, 93 + v], 0.18, 0.9, 0.3),
			rush(0.3, { attack: 0.5, decay: 0.7, gain: 0.4, cutoff: 1800, opens: 3600 }),
			{ instrument: thump(0.4, 0.6, 12), pitch: 45 + v, at: 1 },
		],
		effects: [{ type: "reverb", size: 0.95, mix: 0.45 }],
		loudness: -10,
	}),
	"light-elemental-flight": (v: number): Recipe => ({
		blips: chime([76 + v, 81 + v, 88 + v], 0.12, 0.4, 0.3),
		effects: [{ type: "reverb", size: 0.7, mix: 0.35 }],
		loudness: -18,
	}),
	"light-elemental-impact": (v: number): Recipe => ({
		blips: [
			burst(0, 0.3, 0.7, 3000 + v * 80, 3600),
			...chime([88 + v, 93 + v, 100 + v], 0.03, 0.6, 0.35),
			{ instrument: thump(0.2, 0.5, 10), pitch: 47 + v },
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -11.5,
	}),
} as const;
