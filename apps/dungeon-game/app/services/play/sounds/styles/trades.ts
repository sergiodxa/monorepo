/**
 * What the skeletons, goblins and orcs with a trade sound like: the voice of each people, and what it carries. Every spear
 * is drawn back with the same rising breath, so it is known by ear on any of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TRADES_SPECIES } from "~/app/services/game/styles/trades/species";

import type { Recipe } from "../recipe";

import { bell, burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** A spear drawn back, which rises until it is let go. */
function drawn(): Recipe["blips"][number] {
	return rush(0.05, { attack: 0.34, decay: 0.05, gain: 0.5, cutoff: 900, opens: 2100 });
}

/** A spear run out: a short breath and the tap of its point. */
function thrust(pitch: number): Recipe["blips"] {
	return [
		rush(0, { attack: 0.01, decay: 0.1, gain: 0.9, cutoff: 1700, opens: 2600 }),
		{ instrument: clang(0.07, 0.4), pitch, at: 0.07 },
	];
}

/** The recipes. */
export const trades = {
	"skeleton-lancer-signal": (v: number): Recipe => ({
		blips: [
			drawn(),
			{ instrument: thump(0.04, 0.5, 4), pitch: 74 + v },
			{ instrument: thump(0.04, 0.5, 4), pitch: 79 + v, at: 0.09 },
			{ instrument: thump(0.04, 0.5, 4), pitch: 76 + v, at: 0.18 },
		],
		loudness: -14,
	}),
	"skeleton-lancer-attack": (v: number): Recipe => ({
		blips: thrust(75 + v),
		loudness: -12,
	}),
	"goblin-lancer-signal": (v: number): Recipe => ({
		blips: [
			drawn(),
			{
				instrument: cry({ attack: 0.006, decay: 0.1, gain: 0.6, from: -5, time: 0.05 }),
				pitch: 71 + v,
			},
			{
				instrument: cry({ attack: 0.006, decay: 0.12, gain: 0.6, from: -6, time: 0.06 }),
				pitch: 76 + v,
				at: 0.16,
			},
		],
		loudness: -13.5,
	}),
	"goblin-lancer-attack": (v: number): Recipe => ({
		blips: [
			...thrust(79 + v),
			{
				instrument: cry({ attack: 0.008, decay: 0.14, gain: 0.5, from: 7, time: 0.08 }),
				pitch: 68 + v,
			},
		],
		loudness: -12,
	}),
	"goblin-shield-signal": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.12, 0.5), pitch: 60 + v },
			{ instrument: bell(0.12, 0.5), pitch: 60 + v, at: 0.13 },
			{
				instrument: cry({ attack: 0.006, decay: 0.1, gain: 0.6, from: -5, time: 0.05 }),
				pitch: 66 + v,
				at: 0.24,
			},
		],
		loudness: -13.5,
	}),
	"goblin-shield-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.1, 0.8, 8), pitch: 47 + v },
			{ instrument: bell(0.2, 0.6), pitch: 57 + v, at: 0.02 },
		],
		loudness: -11.5,
	}),
	"orc-warrior-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.12,
					decay: 0.3,
					gain: 0.8,
					from: -6,
					time: 0.3,
					cutoff: 440,
				}),
				pitch: 38 + v,
			},
			rush(0.12, { attack: 0.3, decay: 0.08, gain: 0.35, cutoff: 600, opens: 700 }),
		],
		loudness: -13,
	}),
	"orc-warrior-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.14, gain: 0.9, cutoff: 800, opens: 1500 }),
			{ instrument: thump(0.22, 0.9, 10), pitch: 34 + v, at: 0.08 },
			burst(0.08, 0.12, 0.7, 620, 900),
		],
		loudness: -10.5,
	}),
	"orc-mage-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.3, gain: 0.6, from: 3, time: 0.4, cutoff: 420 }),
				pitch: 43 + v,
			},
			{
				instrument: growl({ attack: 0.2, decay: 0.3, gain: 0.5, from: 3, time: 0.4, cutoff: 620 }),
				pitch: 50 + v,
				at: 0.18,
			},
			...crackle(0.2, 6, 0.4, 0.35, 2400, v),
		],
		loudness: -13.5,
	}),
	"orc-mage-attack": (v: number): Recipe => ({
		blips: [
			burst(0, 0.24, 0.8, 520, 1200),
			{ instrument: thump(0.18, 0.7, 8), pitch: 41 + v },
			...crackle(0.05, 8, 0.35, 0.5, 2200, v),
		],
		loudness: -11.5,
	}),
	"orc-lancer-signal": (v: number): Recipe => ({
		blips: [
			drawn(),
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.26,
					gain: 0.8,
					from: -4,
					time: 0.18,
					cutoff: 500,
				}),
				pitch: 42 + v,
			},
		],
		loudness: -13.5,
	}),
	"orc-lancer-attack": (v: number): Recipe => ({
		blips: [...thrust(67 + v), { instrument: thump(0.12, 0.7, 7), pitch: 40 + v, at: 0.06 }],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof TRADES_SPECIES)[number]>;
