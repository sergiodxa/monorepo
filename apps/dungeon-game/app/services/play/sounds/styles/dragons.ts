/**
 * What the lair of the dragons sounds like: vents that breathe in and out, and its monsters. All dragons roar with one
 * throat and each breathes with the sound of its color; a whelp is the same an octave and a half higher.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DragonColor } from "~/app/services/game/styles/dragons/colors";
import type { DRAGONS_SPECIES } from "~/app/services/game/styles/dragons/species";

import type { Blip, Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The sound of the breath of each color, for one as long as it says. */
const BREATHS: Readonly<Record<DragonColor, (v: number, long: number) => Blip[]>> = {
	red: (v, long) => [
		rush(0, { attack: 0.05, decay: long, gain: 1, cutoff: 700, opens: 1800 }),
		...crackle(0.1, 12, long, 0.5, 2300, v),
	],
	blue: (v, long) => [
		rush(0, { attack: 0.03, decay: long, gain: 1, cutoff: 1500, opens: -700, resonance: 0.6 }),
		...crackle(0.1, 8, long, 0.35, 900, v),
	],
	white: (v, long) => [
		rush(0, { attack: 0.2, decay: long, gain: 0.9, cutoff: 3600, opens: 1500 }),
		{ instrument: bell(0.5, 0.25), pitch: 88 + v, at: 0.2 },
	],
	black: (v, long) => [
		rush(0, { attack: 0.16, decay: long, gain: 0.9, cutoff: 340, opens: 260 }),
		{
			instrument: cry({ attack: 0.2, decay: long, gain: 0.4, from: -5, time: 0.5 }),
			pitch: 41 + v,
		},
	],
	green: (v, long) => [
		rush(0, { attack: 0.1, decay: long, gain: 0.8, cutoff: 1900, opens: -900 }),
		...crackle(0.15, 10, long, 0.45, 1300, v),
	],
};

/** The throat of a grown dragon as it breathes in. */
function roar(v: number, lower: number): Recipe {
	let throat = { attack: 0.14, decay: 0.5, gain: 0.9, from: 7, time: 0.4, cutoff: 420 };
	return {
		blips: [
			{ instrument: growl(throat), pitch: 31 + v - lower },
			{ instrument: growl({ ...throat, gain: 0.5, cutoff: 700 }), pitch: 38 + v - lower, at: 0.08 },
			rush(0.1, { attack: 0.3, decay: 0.4, gain: 0.5, cutoff: 900 }),
		],
		loudness: -12.5,
	};
}

/** The squeak of a whelp as it fills its chest. */
function squeak(v: number, higher: number): Recipe {
	let throat = { attack: 0.03, decay: 0.16, gain: 0.7, from: -6, time: 0.12, cutoff: 1700 };
	return {
		blips: [
			{ instrument: cry(throat), pitch: 66 + v + higher },
			{ instrument: cry({ ...throat, from: 5 }), pitch: 71 + v + higher, at: 0.2 },
		],
		loudness: -13.5,
	};
}

/** The breath of a color out of a grown throat. */
function breathOf(color: DragonColor): (v: number) => Recipe {
	return (v) => ({
		blips: [{ instrument: thump(0.2, 0.8, 9), pitch: 30 + v }, ...BREATHS[color](v, 0.7)],
		loudness: -11,
	});
}

/** The breath of a color out of a small one. */
function puffOf(color: DragonColor): (v: number) => Recipe {
	return (v) => ({
		blips: [burst(0, 0.06, 0.6, 2400), ...BREATHS[color](v + 5, 0.28)],
		loudness: -12.5,
	});
}

/** The recipes, with a signal and an attack for each monster. */
export const dragons = {
	"dragons-gather": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.7, decay: 0.3, gain: 0.8, cutoff: 420, opens: 500 }),
			{ instrument: growl({ attack: 0.4, decay: 0.4, gain: 0.3, cutoff: 200 }), pitch: 29 + v },
		],
		loudness: -16,
	}),
	"dragons-puff": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.16, 0.7, 7), pitch: 33 + v },
			rush(0, { attack: 0.03, decay: 0.45, gain: 1, cutoff: 900, opens: 700 }),
		],
		loudness: -12.5,
	}),
	"red-whelp-signal": (v: number) => squeak(v, 0),
	"red-whelp-attack": puffOf("red"),
	"blue-whelp-signal": (v: number) => squeak(v, 2),
	"blue-whelp-attack": puffOf("blue"),
	"white-whelp-signal": (v: number) => squeak(v, 4),
	"white-whelp-attack": puffOf("white"),
	"black-whelp-signal": (v: number) => squeak(v, -3),
	"black-whelp-attack": puffOf("black"),
	"green-whelp-signal": (v: number) => squeak(v, -1),
	"green-whelp-attack": puffOf("green"),
	"wyvern-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({
					attack: 0.02,
					decay: 0.34,
					gain: 0.8,
					from: -9,
					time: 0.2,
					cutoff: 2300,
				}),
				pitch: 69 + v,
			},
			rush(0.12, { attack: 0.05, decay: 0.2, gain: 0.5, cutoff: 700 }),
		],
		loudness: -13.5,
	}),
	"wyvern-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.04, decay: 0.34, gain: 1, cutoff: 900, opens: 1400 }),
			{ instrument: thump(0.08, 0.5, 6), pitch: 45 + v, at: 0.2 },
		],
		loudness: -11.5,
	}),
	"manticore-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.08, decay: 0.3, gain: 0.7, from: 4, time: 0.2, cutoff: 600 }),
				pitch: 42 + v,
			},
			...crackle(0.2, 6, 0.3, 0.5, 3200, v),
		],
		loudness: -13.5,
	}),
	"manticore-attack": (v: number): Recipe => ({
		blips: [0, 0.05, 0.1].flatMap((at) => [
			burst(at, 0.04, 0.8, 4200),
			{ instrument: thump(0.05, 0.4, 5), pitch: 54 + v, at },
		]),
		loudness: -12,
	}),
	"chimera-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.24,
					gain: 0.8,
					from: 5,
					time: 0.2,
					cutoff: 520,
				}),
				pitch: 38 + v,
			},
			{
				instrument: cry({ attack: 0.02, decay: 0.2, gain: 0.5, from: 2, time: 0.05, cutoff: 1500 }),
				pitch: 62 + v,
				at: 0.16,
			},
			rush(0.32, { attack: 0.06, decay: 0.2, gain: 0.5, cutoff: 4800 }),
		],
		loudness: -13,
	}),
	"chimera-attack": (v: number): Recipe => ({
		blips: [
			burst(0, 0.1, 0.9, 1500, 900),
			{ instrument: thump(0.14, 0.8, 8), pitch: 37 + v },
			rush(0.04, { attack: 0.03, decay: 0.3, gain: 0.7, cutoff: 1100, opens: 900 }),
		],
		loudness: -11.5,
	}),
	"sphinx-signal": (v: number): Recipe => ({
		blips: [0, 0.22, 0.44].map((at, index) => ({
			instrument: bell(0.6, 0.6),
			pitch: [62, 62, 69][index]! + v,
			at,
		})),
		loudness: -14,
	}),
	"sphinx-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 1, 10), pitch: 29 + v },
			{ instrument: clang(0.2, 0.3), pitch: 43 + v },
			...crackle(0.05, 9, 0.4, 0.5, 700, v),
		],
		loudness: -11,
	}),
	"red-dragon-signal": (v: number) => roar(v, 0),
	"red-dragon-attack": breathOf("red"),
	"blue-dragon-signal": (v: number) => roar(v, -2),
	"blue-dragon-attack": breathOf("blue"),
	"white-dragon-signal": (v: number) => roar(v, -3),
	"white-dragon-attack": breathOf("white"),
	"black-dragon-signal": (v: number) => roar(v, 3),
	"black-dragon-attack": breathOf("black"),
	"green-dragon-signal": (v: number) => roar(v, 1),
	"green-dragon-attack": breathOf("green"),
} as const satisfies Recipes<(typeof DRAGONS_SPECIES)[number]>;
