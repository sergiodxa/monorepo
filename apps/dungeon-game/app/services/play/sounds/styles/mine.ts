/**
 * What the mine sounds like: the bell of its rails and the cart, and its three monsters. The Rock Worm grinds
 * stone, the Muki whistles and lights a fuse, and the Ghost Miner drags his breath and his pick.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MINE_SPECIES } from "~/app/services/game/styles/mine/species";

import type { Recipe } from "../recipe";

import { burst, clang, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const mine = {
	"mine-bell": (v: number): Recipe => ({
		blips: [0, 0.22].map((at) => ({ instrument: clang(0.28, 0.6), pitch: 81 + v, at })),
		effects: [{ type: "reverb", size: 0.5, mix: 0.25 }],
		loudness: -15,
	}),
	"mine-cart": (v: number): Recipe => ({
		blips: [
			...Array.from({ length: 9 }, (_, index) => ({
				instrument: thump(0.08, 0.6, 5),
				pitch: 34 + v + (index % 2) * 3,
				at: index * 0.26,
			})),
			...Array.from({ length: 9 }, (_, index) => ({
				instrument: clang(0.05, 0.22),
				pitch: 70 + v + (index % 3) * 2,
				at: index * 0.26 + 0.04,
			})),
			rush(0, { attack: 0.3, decay: 0.9, gain: 0.7, cutoff: 520, resonance: 0.6 }),
		],
		loudness: -11.5,
	}),
	"rock-worm-signal": (v: number): Recipe => ({
		blips: [
			...crackle(0, 12, 0.7, 0.6, 900 + v * 80, v),
			{
				instrument: growl({
					attack: 0.2,
					decay: 0.24,
					gain: 0.7,
					from: -5,
					time: 0.3,
					cutoff: 260,
				}),
				pitch: 31 + v,
			},
		],
		loudness: -13.5,
	}),
	"rock-worm-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.26, 0.9, 12), pitch: 33 + v },
			burst(0, 0.14, 0.9, 1100, 900),
			...crackle(0.08, 9, 0.5, 0.5, 1700, v),
		],
		loudness: -11,
	}),
	"muki-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.01, decay: 0.1, gain: 0.6, from: -4, time: 0.06 }),
				pitch: 79 + v,
			},
			{
				instrument: cry({ attack: 0.01, decay: 0.16, gain: 0.6, from: 5, time: 0.1 }),
				pitch: 84 + v,
				at: 0.22,
			},
			rush(0.42, { attack: 0.03, decay: 0.32, gain: 0.5, cutoff: 5200, resonance: 0.3 }),
		],
		loudness: -13.5,
	}),
	"muki-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.14, gain: 0.7, cutoff: 1300, opens: 1800 }),
			...crackle(0.12, 8, 0.6, 0.4, 5600, v),
		],
		loudness: -12.5,
	}),
	"ghost-miner-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: cry({ attack: 0.22, decay: 0.3, gain: 0.5, from: -7, time: 0.4, cutoff: 700 }),
				pitch: 57 + v,
			},
			{ instrument: clang(0.1, 0.3), pitch: 76 + v, at: 0.1 },
			{ instrument: clang(0.1, 0.4), pitch: 76 + v, at: 0.5 },
		],
		effects: [{ type: "reverb", size: 0.7, mix: 0.35 }],
		loudness: -14,
	}),
	"ghost-miner-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.12, gain: 0.8, cutoff: 1100, opens: 2400 }),
			{ instrument: clang(0.14, 0.7), pitch: 64 + v, at: 0.16 },
		],
		loudness: -11.5,
	}),
	"orc-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.05,
					decay: 0.24,
					gain: 0.8,
					from: -4,
					time: 0.15,
					cutoff: 480,
				}),
				pitch: 40 + v,
			},
			{ instrument: clang(0.1, 0.4), pitch: 62 + v, at: 0.2 },
		],
		loudness: -13.5,
	}),
	"orc-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.9, 8), pitch: 36 + v },
			{ instrument: clang(0.16, 0.7), pitch: 58 + v, at: 0.05 },
		],
		loudness: -11.5,
	}),
	"troll-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.25,
					decay: 0.45,
					gain: 0.9,
					from: -5,
					time: 0.4,
					cutoff: 320,
				}),
				pitch: 29 + v,
			},
			...crackle(0.1, 8, 0.6, 0.4, 700 + v * 60, v),
		],
		loudness: -13.5,
	}),
	"troll-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 0.2, gain: 0.7, cutoff: 700, opens: 900 }),
			{ instrument: thump(0.32, 1, 12), pitch: 28 + v, at: 0.18 },
			burst(0.18, 0.2, 0.8, 900, 400),
		],
		loudness: -11.5,
	}),
} as const satisfies Recipes<(typeof MINE_SPECIES)[number]>;
