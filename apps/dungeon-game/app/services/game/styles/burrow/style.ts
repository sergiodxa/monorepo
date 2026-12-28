/**
 * The groups that wait in the Burrow and the soft ground of its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Patches } from "../crypt/patches";

import { defineStyle } from "../style";

import { laySoftGround, SOFT_GROUND, tileUnder } from "./soft-ground";

/** The style, as the generator of the floors reads it. */
export const BURROW = defineStyle<Patches>({
	id: "burrow",
	parties: [
		{ from: 1, species: ["rat", "rat", "rat"] },
		{ from: 1, species: ["kobold"] },
		{ from: 1, species: ["giant-rat"] },
		{ from: 2, species: ["rat", "rat", "rat", "rat"] },
		{ from: 2, species: ["kobold", "rat", "rat"] },
		{ from: 2, species: ["kobold", "goblin"] },
		{ from: 3, species: ["giant-rat", "rat", "rat", "rat"] },
		{ from: 3, species: ["kobold", "kobold"] },
		{ from: 3, species: ["giant-rat", "kobold"] },
	],
	numbers: SOFT_GROUND,
	lay: laySoftGround,
	changes: (laid, at, spent) =>
		spent.includes(tileUnder(laid, at)) ? { speed: SOFT_GROUND.hole } : null,
});
