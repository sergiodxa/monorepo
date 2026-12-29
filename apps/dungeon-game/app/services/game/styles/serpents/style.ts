/**
 * The groups that wait in the Temple of Serpents and the heads of stone in its walls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { StoneHeads } from "./stone-heads";

import { layHeads, STONE_HEADS } from "./stone-heads";

/** The style, as the generator of the floors reads it. */
export const SERPENTS = defineStyle<StoneHeads>({
	id: "serpents",
	parties: [
		{ from: 1, species: ["lamia"] },
		{ from: 1, species: ["basilisk"] },
		{ from: 1, species: ["gorgon"] },
		{ from: 2, species: ["lamia", "eel"] },
		{ from: 2, species: ["basilisk", "crab"] },
		{ from: 2, species: ["gorgon", "jelly", "jelly"] },
		{ from: 2, species: ["lamia", "siren"] },
		{ from: 3, species: ["lamia", "gorgon"] },
		{ from: 3, species: ["basilisk", "lamia"] },
		{ from: 3, species: ["gorgon", "drowned"] },
		{ from: 3, species: ["lamia", "lamia"] },
	],
	numbers: STONE_HEADS,
	lay: layHeads,
});
