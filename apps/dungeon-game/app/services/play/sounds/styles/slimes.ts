/**
 * What the slimes sound like: one wet voice for all of them, at a pitch of its own for each and with what it carries
 * inside.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SlimeSpecies } from "~/app/services/game/styles/slimes/species";

import type { Recipe } from "../recipe";

import { bell, burst, crackle, cry, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** A slime as it gathers itself: the same wet sound, higher or lower, and what it carries. */
function gathers(pitch: number, ...carried: Recipe["blips"]): Recipe {
	return {
		blips: [
			{
				instrument: cry({ attack: 0.05, decay: 0.2, gain: 0.5, from: -6, time: 0.2, cutoff: 500 }),
				pitch: 50 + pitch,
			},
			burst(0.1, 0.16, 0.6, 420, 300),
			...carried,
		],
		loudness: -13.5,
	};
}

/** A slime as it lands. */
function lands(pitch: number, ...carried: Recipe["blips"]): Recipe {
	return {
		blips: [
			burst(0, 0.12, 0.9, 700, 500),
			{ instrument: thump(0.12, 0.7, 10), pitch: 45 + pitch, at: 0.05 },
			...carried,
		],
		loudness: -11.5,
	};
}

/** The recipes. */
export const slimes = {
	"golden-found": (v: number): Recipe => ({
		blips: [76, 80, 83, 88].map((pitch, index) => ({
			instrument: bell(0.35, 0.5),
			pitch: pitch + v,
			at: index * 0.08,
		})),
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -12,
	}),
	"slime-signal": (v: number): Recipe => gathers(v),
	"slime-attack": (v: number): Recipe => lands(v),
	"yellow-slime-signal": (v: number): Recipe =>
		gathers(v + 4, ...crackle(0.05, 6, 0.2, 0.4, 5200, v)),
	"yellow-slime-attack": (v: number): Recipe =>
		lands(v + 4, ...crackle(0.05, 6, 0.2, 0.4, 5200, v)),
	"brown-slime-signal": (v: number): Recipe => gathers(v - 7, ...crackle(0, 7, 0.3, 0.5, 600, v)),
	"brown-slime-attack": (v: number): Recipe => lands(v - 7, ...crackle(0, 7, 0.3, 0.5, 600, v)),
	"gray-slime-signal": (v: number): Recipe =>
		gathers(v - 4, ...crackle(0.03, 6, 0.24, 0.4, 2400, v)),
	"gray-slime-attack": (v: number): Recipe => lands(v - 4, ...crackle(0.03, 6, 0.24, 0.4, 2400, v)),
	"crystal-slime-signal": (v: number): Recipe =>
		gathers(v + 3, { instrument: bell(0.25, 0.35), pitch: 88 + v, at: 0.04 }),
	"crystal-slime-attack": (v: number): Recipe =>
		lands(v + 3, { instrument: bell(0.25, 0.35), pitch: 88 + v, at: 0.04 }),
	"sand-slime-signal": (v: number): Recipe =>
		gathers(v - 2, rush(0, { attack: 0.02, decay: 0.24, gain: 0.5, cutoff: 1800, opens: 900 })),
	"sand-slime-attack": (v: number): Recipe =>
		lands(v - 2, rush(0, { attack: 0.02, decay: 0.24, gain: 0.5, cutoff: 1800, opens: 900 })),
	"wine-slime-signal": (v: number): Recipe =>
		gathers(v - 3, { instrument: bell(0.3, 0.35), pitch: 65 + v, at: 0.06 }),
	"wine-slime-attack": (v: number): Recipe =>
		lands(v - 3, { instrument: bell(0.3, 0.35), pitch: 58 + v, at: 0.04 }),
	"indigo-slime-signal": (v: number): Recipe =>
		gathers(v - 9, { instrument: thump(0.2, 0.5, 6), pitch: 38 + v, at: 0.1 }),
	"indigo-slime-attack": (v: number): Recipe =>
		lands(v - 9, { instrument: thump(0.3, 0.9, 10), pitch: 31 + v, at: 0.06 }),
	"rust-slime-signal": (v: number): Recipe =>
		gathers(v - 3, { instrument: bell(0.2, 0.3), pitch: 67 + v, at: 0.06 }),
	"rust-slime-attack": (v: number): Recipe =>
		lands(v - 3, { instrument: bell(0.18, 0.4), pitch: 64 + v, at: 0.03 }),
	"crimson-slime-signal": (v: number): Recipe =>
		gathers(v + 1, ...crackle(0.02, 8, 0.24, 0.45, 1500, v)),
	"crimson-slime-attack": (v: number): Recipe =>
		lands(v + 1, ...crackle(0.02, 8, 0.24, 0.45, 1500, v)),
	"pink-slime-signal": (v: number): Recipe =>
		gathers(v + 6, { instrument: bell(0.2, 0.25), pitch: 81 + v, at: 0.06 }),
	"pink-slime-attack": (v: number): Recipe =>
		lands(v + 6, rush(0.08, { attack: 0.08, decay: 0.4, gain: 0.5, cutoff: 3000, opens: 1200 })),
	"sky-slime-signal": (v: number): Recipe =>
		gathers(v + 7, rush(0.1, { attack: 0.2, decay: 0.1, gain: 0.5, cutoff: 1400, opens: 1800 })),
	"sky-slime-attack": (v: number): Recipe =>
		lands(v + 1, rush(0, { attack: 0.01, decay: 0.3, gain: 0.6, cutoff: 1000, opens: 1600 })),
	"olive-slime-signal": (v: number): Recipe =>
		gathers(v - 5, burst(0, 0.24, 0.6, 300, 260), burst(0.18, 0.1, 0.4, 520, 300)),
	"olive-slime-attack": (v: number): Recipe => lands(v - 5, ...crackle(0.04, 5, 0.22, 0.4, 480, v)),
	"striped-slime-signal": (v: number): Recipe =>
		gathers(v + 2, rush(0, { attack: 0.06, decay: 0.24, gain: 0.5, cutoff: 3400, opens: 700 })),
	"striped-slime-attack": (v: number): Recipe =>
		lands(v + 2, rush(0, { attack: 0.01, decay: 0.16, gain: 0.7, cutoff: 2200, opens: -800 })),
	"purple-slime-signal": (v: number): Recipe => gathers(v - 1, burst(0.12, 0.12, 0.4, 900, 200)),
	"purple-slime-attack": (v: number): Recipe =>
		lands(v - 1, ...crackle(0.06, 6, 0.3, 0.35, 900, v)),
	"orange-slime-signal": (v: number): Recipe => gathers(v - 6, burst(0.05, 0.2, 0.5, 260, 180)),
	"orange-slime-attack": (v: number): Recipe =>
		lands(v - 6, rush(0.06, { attack: 0.02, decay: 0.3, gain: 0.5, cutoff: 2400, opens: -900 })),
	"silk-slime-signal": (v: number): Recipe =>
		gathers(v + 5, rush(0, { attack: 0.1, decay: 0.12, gain: 0.4, cutoff: 4200, opens: 900 })),
	"silk-slime-attack": (v: number): Recipe => lands(v + 5, burst(0.06, 0.2, 0.5, 2600, 900)),
	"blue-slime-signal": (v: number): Recipe =>
		gathers(v + 1, ...crackle(0.04, 4, 0.24, 0.4, 760, v)),
	"blue-slime-attack": (v: number): Recipe => lands(v + 1, ...crackle(0.06, 5, 0.3, 0.45, 820, v)),
	"turquoise-slime-signal": (v: number): Recipe =>
		gathers(v + 3, rush(0.05, { attack: 0.2, decay: 0.1, gain: 0.5, cutoff: 900, opens: 1100 })),
	"turquoise-slime-attack": (v: number): Recipe =>
		lands(v + 3, rush(0.05, { attack: 0.03, decay: 0.45, gain: 0.8, cutoff: 1700, opens: -900 })),
	"coral-slime-signal": (v: number): Recipe => gathers(v + 7, burst(0.16, 0.08, 0.5, 1100, 400)),
	"coral-slime-attack": (v: number): Recipe => lands(v + 7, burst(0.09, 0.1, 0.5, 1000, 400)),
	"red-slime-signal": (v: number): Recipe => gathers(v + 0, ...crackle(0, 9, 0.26, 0.4, 1900, v)),
	"red-slime-attack": (v: number): Recipe =>
		lands(v + 0, rush(0.04, { attack: 0.02, decay: 0.36, gain: 0.7, cutoff: 1300, opens: 900 })),
	"lava-slime-signal": (v: number): Recipe => gathers(v - 10, burst(0, 0.3, 0.7, 220, 160)),
	"lava-slime-attack": (v: number): Recipe => lands(v - 10, ...crackle(0.04, 9, 0.4, 0.5, 700, v)),
	"bronze-slime-signal": (v: number): Recipe =>
		gathers(v - 5, { instrument: bell(0.4, 0.4), pitch: 55 + v, at: 0.05 }),
	"bronze-slime-attack": (v: number): Recipe =>
		lands(v - 5, { instrument: bell(0.5, 0.5), pitch: 50 + v, at: 0.03 }),
	"white-slime-signal": (v: number): Recipe =>
		gathers(v + 4, { instrument: bell(0.2, 0.25), pitch: 93 + v, at: 0.08 }),
	"white-slime-attack": (v: number): Recipe => lands(v + 4, ...crackle(0.03, 6, 0.2, 0.4, 4200, v)),
	"clear-slime-signal": (v: number): Recipe =>
		gathers(v + 8, { instrument: bell(0.3, 0.2), pitch: 98 + v, at: 0.1 }),
	"clear-slime-attack": (v: number): Recipe =>
		lands(v + 8, rush(0, { attack: 0.05, decay: 0.4, gain: 0.5, cutoff: 5000, opens: -1800 })),
	"silver-slime-signal": (v: number): Recipe =>
		gathers(v - 2, {
			instrument: cry({ attack: 0.04, decay: 0.2, gain: 0.35, from: 5, time: 0.16, cutoff: 900 }),
			pitch: 57 + v,
			at: 0.06,
		}),
	"silver-slime-attack": (v: number): Recipe => lands(v - 2, burst(0.04, 0.12, 0.5, 1500, 600)),
	"black-slime-signal": (v: number): Recipe =>
		gathers(v - 12, rush(0, { attack: 0.2, decay: 0.2, gain: 0.5, cutoff: 300, opens: -120 })),
	"black-slime-attack": (v: number): Recipe =>
		lands(v - 12, { instrument: thump(0.4, 0.8, 6), pitch: 29 + v, at: 0.06 }),
	"shifting-slime-signal": (v: number): Recipe =>
		gathers(
			v + 2,
			{ instrument: bell(0.25, 0.3), pitch: 74 + v, at: 0.02 },
			{ instrument: bell(0.25, 0.3), pitch: 80 + v, at: 0.1 },
		),
	"shifting-slime-attack": (v: number): Recipe =>
		lands(v + 2, { instrument: bell(0.3, 0.35), pitch: 69 + v, at: 0.05 }),
	"golden-slime-signal": (v: number): Recipe =>
		gathers(v + 9, { instrument: bell(0.3, 0.4), pitch: 91 + v }),
	"golden-slime-attack": (v: number): Recipe =>
		lands(v + 9, { instrument: bell(0.3, 0.4), pitch: 86 + v }),
} as const satisfies Recipes<SlimeSpecies>;
