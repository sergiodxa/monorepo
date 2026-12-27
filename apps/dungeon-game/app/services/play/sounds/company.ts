/**
 * The sounds of the companions: a paper signed at the Guild, a blow struck between two, somebody who
 * needs a hand and the one who gives it. The good ones share their notes, so they are known by ear.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "./recipe";

import { burst, chime, clang, crackle, rush, thump } from "./recipe";

/** Their recipes, each given the number of its variant to shift by. */
export const company = {
	"company-hired": (v: number): Recipe => ({
		blips: [
			...crackle(0, 5, 0.3, 0.3, 2600, v),
			{ instrument: thump(0.12, 0.5, 6), pitch: 43 + v, at: 0.42 },
			...chime([62 + v, 69 + v, 74 + v], 0.16, 0.5, 0.3).map((blip) => ({
				...blip,
				at: blip.at! + 0.5,
			})),
		],
		effects: [{ type: "reverb", size: 0.35, mix: 0.18 }],
		loudness: -16,
	}),
	"company-joined": (v: number): Recipe => ({
		blips: chime([62 + v, 69 + v], 0.18, 0.4, 0.35),
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -19,
	}),
	"company-opening": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.03, decay: 0.12, gain: 0.5, cutoff: 1400 + v * 120, opens: 3000 }),
			{ instrument: clang(0.1, 0.35), pitch: 74 + v, at: 0.08 },
			...chime([81 + v, 86 + v], 0.1, 0.25, 0.3).map((blip) => ({ ...blip, at: blip.at! + 0.1 })),
		],
		loudness: -17,
	}),
	"team-blow": (v: number): Recipe => ({
		blips: [
			burst(0, 0.12, 0.9, 1400 + v * 100, 4200),
			{ instrument: thump(0.34, 1, 16), pitch: 31 + v },
			{ instrument: clang(0.22, 0.45), pitch: 62 + v, at: 0.02 },
			...chime([62 + v, 69 + v, 74 + v, 81 + v], 0.07, 0.7, 0.32).map((blip) => ({
				...blip,
				at: blip.at! + 0.1,
			})),
		],
		effects: [{ type: "reverb", size: 0.5, mix: 0.2 }],
		loudness: -11,
	}),
	"company-knelt": (v: number): Recipe => ({
		blips: [
			{ instrument: thump(0.2, 0.7, 7), pitch: 36 + v },
			...chime([69 + v, 65 + v, 69 + v, 65 + v], 0.26, 0.24, 0.4),
		],
		loudness: -14,
	}),
	"company-helped": (v: number): Recipe => ({
		blips: chime([57 + v, 62 + v, 69 + v, 74 + v], 0.14, 0.5, 0.34),
		effects: [{ type: "reverb", size: 0.4, mix: 0.2 }],
		loudness: -16,
	}),
	"company-left": (v: number): Recipe => ({
		blips: chime([69 + v, 62 + v], 0.3, 0.6, 0.3),
		effects: [{ type: "reverb", size: 0.6, mix: 0.3 }],
		loudness: -19,
	}),
	"trust-grew": (v: number): Recipe => ({
		blips: chime([62 + v, 66 + v, 69 + v, 74 + v, 78 + v], 0.16, 0.7, 0.3),
		effects: [{ type: "reverb", size: 0.6, mix: 0.32 }],
		loudness: -16,
	}),
};
