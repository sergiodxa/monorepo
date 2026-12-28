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
	"golden-slime-signal": (v: number): Recipe =>
		gathers(v + 9, { instrument: bell(0.3, 0.4), pitch: 91 + v }),
	"golden-slime-attack": (v: number): Recipe =>
		lands(v + 9, { instrument: bell(0.3, 0.4), pitch: 86 + v }),
} as const satisfies Recipes<SlimeSpecies>;
