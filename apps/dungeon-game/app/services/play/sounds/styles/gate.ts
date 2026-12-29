/**
 * What is heard in the Gate of Demons: glyphs that hum before they burn, a fuse, wings, three heads and the ring imps come
 * from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GATE_SPECIES } from "~/app/services/game/styles/gate/species";

import type { Recipe } from "../recipe";

import { bell, burst, crackle, cry, growl, rush, thump } from "../recipe";

import type { Recipes } from "./voices";

/** The recipes. */
export const gate = {
	"gate-glyph": (v: number): Recipe => ({
		blips: [
			{ instrument: bell(0.7, 0.5), pitch: 57 + v },
			{ instrument: bell(0.7, 0.4), pitch: 63 + v, at: 0.2 },
			{ instrument: bell(0.6, 0.4), pitch: 69 + v, at: 0.4 },
			rush(0.3, { attack: 0.6, decay: 0.3, gain: 0.3, cutoff: 500, opens: 1600 }),
		],
		loudness: -14,
	}),
	"gate-column": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.3, 0.9, 10), pitch: 29 + v },
			rush(0, { attack: 0.03, decay: 0.6, gain: 1, cutoff: 800, opens: 2200 }),
			...crackle(0.1, 12, 0.6, 0.4, 2600, v),
		],
		loudness: -11.5,
	}),
	"live-bomb-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.05, decay: 1, gain: 0.6, cutoff: 5600, opens: 1200 }),
			...crackle(0, 26, 1.1, 0.4, 4800, v),
			{
				instrument: cry({ attack: 0.03, decay: 0.12, gain: 0.4, from: 5, time: 0.1, cutoff: 1600 }),
				pitch: 72 + v,
			},
		],
		loudness: -14,
	}),
	"live-bomb-attack": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.4, 1, 14), pitch: 27 + v },
			burst(0, 0.4, 1, 900, 900),
			...crackle(0.1, 12, 0.5, 0.5, 1900, v),
		],
		loudness: -10.5,
	}),
	"succubus-signal": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.08, decay: 0.2, gain: 0.6, cutoff: 1300, opens: 900 }),
			{ instrument: bell(0.5, 0.35), pitch: 74 + v, at: 0.1 },
			{ instrument: bell(0.5, 0.3), pitch: 79 + v, at: 0.25 },
		],
		loudness: -14,
	}),
	"succubus-attack": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.2, gain: 0.9, cutoff: 2600, opens: -1200 }),
			{
				instrument: cry({
					attack: 0.03,
					decay: 0.2,
					gain: 0.5,
					from: -4,
					time: 0.12,
					cutoff: 1500,
				}),
				pitch: 67 + v,
			},
		],
		loudness: -12,
	}),
	"greater-demon-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.2, decay: 0.55, gain: 0.9, from: 5, time: 0.5, cutoff: 360 }),
				pitch: 29 + v,
			},
			rush(0.1, { attack: 0.3, decay: 0.4, gain: 0.6, cutoff: 500, opens: 1500 }),
			...crackle(0.2, 10, 0.6, 0.4, 1900, v),
		],
		loudness: -12.5,
	}),
	"greater-demon-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.03,
					decay: 0.3,
					gain: 0.8,
					from: -7,
					time: 0.2,
					cutoff: 520,
				}),
				pitch: 33 + v,
			},
			rush(0, { attack: 0.02, decay: 0.24, gain: 0.9, cutoff: 1500, opens: -600 }),
			{ instrument: thump(0.2, 0.7, 8), pitch: 31 + v, at: 0.04 },
		],
		loudness: -11,
	}),
	"cerberus-signal": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({ attack: 0.06, decay: 0.3, gain: 0.7, from: 3, time: 0.2, cutoff: 460 }),
				pitch: 36 + v,
			},
			{
				instrument: growl({
					attack: 0.06,
					decay: 0.26,
					gain: 0.5,
					from: 3,
					time: 0.2,
					cutoff: 520,
				}),
				pitch: 41 + v,
				at: 0.12,
			},
			{
				instrument: growl({
					attack: 0.08,
					decay: 0.34,
					gain: 0.6,
					from: -3,
					time: 0.25,
					cutoff: 380,
				}),
				pitch: 32 + v,
				at: 0.22,
			},
		],
		loudness: -12.5,
	}),
	"cerberus-attack": (v: number): Recipe => ({
		blips: [
			{
				instrument: growl({
					attack: 0.02,
					decay: 0.2,
					gain: 0.9,
					from: -8,
					time: 0.12,
					cutoff: 640,
				}),
				pitch: 38 + v,
			},
			burst(0, 0.12, 0.7, 900, 0),
			{
				instrument: growl({
					attack: 0.03,
					decay: 0.3,
					gain: 0.6,
					from: -5,
					time: 0.2,
					cutoff: 460,
				}),
				pitch: 33 + v,
				at: 0.1,
			},
		],
		loudness: -11,
	}),
} as const satisfies Recipes<(typeof GATE_SPECIES)[number]>;
