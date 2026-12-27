/**
 * The groups that wait in the Wolf's Lair and the deep snow it lays in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Patches } from "../crypt/patches";

import { isOnPatch } from "../crypt/patches";
import { defineStyle } from "../style";

import { FURY } from "./berserker";
import { BLOCKS } from "./ice-giant";
import { DEEP_SNOW, laySnow } from "./snow";

/** The style, as the generator of the floors reads it. */
export const LAIR = defineStyle<Patches>({
	id: "lair",
	parties: [
		{ from: 1, species: ["berserker"] },
		{ from: 1, species: ["raven", "raven", "raven"] },
		{ from: 1, species: ["ice-giant"] },
		{ from: 2, species: ["raven", "raven", "ice-wolf"] },
		{ from: 2, species: ["berserker", "wisp", "wisp"] },
		{ from: 3, species: ["ice-giant", "raven", "raven"] },
		{ from: 3, species: ["berserker", "berserker"] },
		{ from: 4, species: ["ice-giant", "frost-archer"] },
		{ from: 4, species: ["berserker", "raven", "raven", "raven"] },
		{ from: 5, species: ["berserker", "ice-giant", "raven", "raven"] },
	],
	numbers: { ...DEEP_SNOW, blocks: BLOCKS.most, fury: FURY.most },
	lay: laySnow,
	changes: (laid, at) => (isOnPatch(laid, at) ? { noise: DEEP_SNOW.noise } : null),
});
